from drf_spectacular.utils import extend_schema
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@extend_schema(responses={200: dict}, description="Liveness probe used for wake-up pings.")
@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def health(request):
    """Cheap liveness check: no database access, so it answers as soon as the process is up."""
    return Response({"status": "ok"})
