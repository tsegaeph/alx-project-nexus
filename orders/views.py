from decimal import Decimal

from django.db import transaction
from django.db.models import F, Sum
from django.db.models.functions import TruncDay, TruncMonth, TruncWeek
from django.utils.timezone import now
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from products.models import Product

from .models import CartItem, Order, OrderItem, SellerIncome
from .pricing import calculate_totals
from .serializers import CartItemSerializer, OrderSerializer, SellerOrderSerializer

class CartViewSet(viewsets.ModelViewSet):
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None  # a cart is small and must always be returned whole

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return CartItem.objects.none()
        return CartItem.objects.filter(customer=self.request.user).select_related('product').order_by('-added_at')

    def perform_create(self, serializer):
        serializer.save(customer=self.request.user)

    @extend_schema(responses=inline_serializer('CartSummary', fields={
        'subtotal': serializers.DecimalField(max_digits=12, decimal_places=2),
        'shipping': serializers.DecimalField(max_digits=12, decimal_places=2),
        'tax': serializers.DecimalField(max_digits=12, decimal_places=2),
        'total': serializers.DecimalField(max_digits=12, decimal_places=2),
        'item_count': serializers.IntegerField(),
    }))
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """GET /api/cart/summary/ - the exact totals checkout will charge."""
        items = self.get_queryset()
        return Response(calculate_totals((ci.product, ci.quantity) for ci in items).as_dict())

    @action(detail=False, methods=['delete'])
    def clear(self, request):
        CartItem.objects.filter(customer=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Order.objects.none()
        user = self.request.user

        # If seller → return orders that include seller’s products
        if hasattr(user, "is_seller") and user.is_seller:
            return Order.objects.filter(
                items__product__owner=user
            ).distinct().prefetch_related('items__product', 'customer').order_by('-created_at')

        # For normal customers → only their orders
        return Order.objects.filter(
            customer=user
        ).prefetch_related('items__product').order_by('-created_at')

    
    http_method_names = ['get', 'post', 'patch', 'head', 'options']

    def partial_update(self, request, *args, **kwargs):
        return Response(status=status.HTTP_405_METHOD_NOT_ALLOWED)

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        user = request.user
        phone = (request.data.get('phone') or '').strip()
        address = (request.data.get('address') or '').strip()
        if not phone or not address:
            return Response({'detail': 'Phone and address are required.'}, status=status.HTTP_400_BAD_REQUEST)

        cart_items = list(CartItem.objects.filter(customer=user).select_related('product'))
        if not cart_items:
            return Response({'detail': 'Your cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        # Lock the products so two checkouts can't oversell the same stock.
        products = {
            p.id: p
            for p in Product.objects.select_for_update().filter(id__in=[ci.product_id for ci in cart_items])
        }
        problems = [
            f"Only {products[ci.product_id].stock} of {products[ci.product_id].name} left."
            if products[ci.product_id].stock > 0
            else f"{products[ci.product_id].name} is out of stock."
            for ci in cart_items
            if ci.quantity > products[ci.product_id].stock
        ]
        if problems:
            return Response({'detail': ' '.join(problems)}, status=status.HTTP_409_CONFLICT)

        totals = calculate_totals((products[ci.product_id], ci.quantity) for ci in cart_items)
        order = Order.objects.create(
            customer=user,
            phone=phone,
            address=address,
            subtotal=totals.subtotal,
            shipping=totals.shipping,
            tax=totals.tax,
            total=totals.total,
        )
        OrderItem.objects.bulk_create(
            OrderItem(order=order, product=products[ci.product_id], quantity=ci.quantity,
                      price=products[ci.product_id].price)
            for ci in cart_items
        )
        for ci in cart_items:
            Product.objects.filter(id=ci.product_id).update(stock=F('stock') - ci.quantity)

        CartItem.objects.filter(customer=user).delete()
        return Response(self.get_serializer(order).data, status=status.HTTP_201_CREATED)

    # Seller-facing orders: list orders that contain seller's products
    @action(detail=False, methods=['get'], url_path='my', serializer_class=SellerOrderSerializer)
    def my_orders(self, request):
        user = request.user
        orders = Order.objects.filter(items__product__owner=user).distinct().prefetch_related('items__product', 'customer').order_by('-created_at')
        serializer = self.get_serializer(orders, many=True, context={'request': request})
        return Response(serializer.data)

    # mark delivered (seller)
    @action(detail=True, methods=['patch'], url_path='mark_delivered', serializer_class=SellerOrderSerializer)
    def mark_delivered(self, request, pk=None):
        order = self.get_object()
        user = request.user

        # Seller's items in this order
        seller_items = order.items.filter(product__owner=user)

        if not seller_items.exists():
            return Response({'detail': 'No permission for this order'}, status=status.HTTP_403_FORBIDDEN)

        # Mark only THIS seller's items delivered
        seller_items.update(delivered=True)

        # Compute income for this seller
        seller_amount = sum(item.price * item.quantity for item in seller_items)
        
        # ✅ FIX: This SellerIncome creation correctly records income upon delivery
        SellerIncome.objects.get_or_create(
            seller=user,
            order=order,
            defaults={'amount': seller_amount}
        )

        # Update overall order status if all items delivered
        if not order.items.filter(delivered=False).exists():
            order.status = 'delivered'
            order.save()

        return Response(self.get_serializer(order, context={'request': request}).data, status=status.HTTP_200_OK)

    # income aggregation endpoint for seller
    @action(detail=False, methods=['get'], url_path='income')
    def income(self, request):
        user = request.user
        rng = request.query_params.get('range', 'monthly')
        # Setting a sensible default for days/periods to avoid excessive querying
        days = int(request.query_params.get('days', 30)) 

        qs = SellerIncome.objects.filter(seller=user)

        # Grouping for chart data
        if rng == 'daily':
            agg = qs.annotate(period=TruncDay('created_at')).values('period').annotate(total=Sum('amount')).order_by('period')
        elif rng == 'weekly':
            agg = qs.annotate(period=TruncWeek('created_at')).values('period').annotate(total=Sum('amount')).order_by('period')
        else:  # monthly
            agg = qs.annotate(period=TruncMonth('created_at')).values('period').annotate(total=Sum('amount')).order_by('period')
        
        # Limit aggregation results (optional, but good practice)
        agg = agg[:days]

        labels = []
        values = []
        total_income = Decimal('0.00') # This will be the total for the displayed range

        for row in agg:
            period = row['period']
            total = row['total'] or Decimal('0.00')
            labels.append(period.isoformat() if hasattr(period, 'isoformat') else str(period))
            values.append(float(total))
            total_income += total

        # Lifetime total
        lifetime = qs.aggregate(sum_all=Sum('amount'))['sum_all'] or Decimal('0.00')

        today = now().date()
        today_income = qs.filter(created_at__date=today).aggregate(
            total=Sum('amount')
        )['total'] or Decimal('0.00')
        
        return Response({
            'labels': labels,
            'values': values,
            'today': float(today_income), # Use 'today' key for the daily card
            'lifetime_total': float(lifetime)
        })