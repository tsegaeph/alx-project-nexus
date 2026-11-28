<div align="center">

<img src="nexus-frontend/public/favicon.svg" width="64" height="64" alt="Nexus logo" />

# Nexus

**A full-stack multi-vendor e-commerce platform. Shoppers browse and check out; sellers run their own store with inventory, order fulfilment and income analytics.**

[![CI](https://github.com/tsegaeph/alx-project-nexus/actions/workflows/ci.yml/badge.svg)](https://github.com/tsegaeph/alx-project-nexus/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-5.2-092E20?logo=django&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)

**[Live demo](https://nexuss-cyan.vercel.app)** · **[API docs (Swagger)](https://nexus-api-flom.onrender.com/api/docs/)** · **[API base](https://nexus-api-flom.onrender.com/api/)**

</div>

> **Try it without signing up.** On the landing page, click **Explore as a shopper** or **Explore as a seller**,
> or sign in with `customer@nexus.demo` / `seller@nexus.demo` (password `NexusDemo#2025`).
>
> The API runs on Render's free plan, which sleeps when idle. The first request can take about 50 seconds,
> and the app shows a "waking up the server" notice while it does.

---

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [API overview](#api-overview)
- [Running locally](#running-locally)
- [Environment variables](#environment-variables)
- [Testing & CI](#testing--ci)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Engineering notes](#engineering-notes)
- [Author](#author)

---

## Screenshots

![Landing page](docs/screenshots/landing.png)

| Shop | Product page |
| :---: | :---: |
| ![Shop with filters](docs/screenshots/shop.png) | ![Product detail](docs/screenshots/product.png) |
| **Cart & checkout** | **Seller dashboard** |
| ![Cart](docs/screenshots/cart.png) | ![Seller dashboard](docs/screenshots/seller-dashboard.png) |

---

## Features

### For shoppers
- **Browse without an account.** Search, category filters, in-stock filter and sorting are all kept in the URL, so a filtered view can be shared.
- **Product pages** with an image gallery, live stock ("Only 3 left"), quantity picker, *Buy now* and related products.
- **Cart** with instant quantity updates. **Totals are calculated by the server**, so the cart shows exactly what checkout charges.
- **Checkout** re-checks stock under a database lock, so two people can't buy the last item at the same time.
- **Order history** with per-item delivery status.
- *Add to cart* while signed out takes you to sign-in, then back to where you were, with the item added.
- **Sign in with Google** (Google Identity Services): one click, new accounts get the role picked on the sign-up screen.

### For sellers
- **Dashboard:** today's and lifetime income, orders to deliver, low-stock alerts, and a daily/weekly/monthly income chart.
- **Product management:** drag-and-drop main image and gallery (up to 6), pricing, stock, shipping fee, tax rate and details, plus editing and deleting.
- **Categories** with icons. A category that still has products can't be deleted.
- **Order fulfilment:** customer contact details, your items in each order, and your share of the total. Marking items delivered records income.
- **Setup checklist** for new sellers.

### Across the app
- **Light and dark themes.** Follows the OS setting by default, remembers your choice, and doesn't flash on load.
- **Responsive from 360px to desktop:** hamburger menu and slide-in seller sidebar on mobile; bottom-sheet modals on phones.
- **Accessible:** proper labels, focus trapping in dialogs, keyboard-navigable menus, WCAG AA colour contrast, reduced-motion support.
- **Polish:** loading skeletons, empty states, toasts, button loading states, page transitions.
- **Cold-start banner:** pings `/api/health/` on load and explains the wait when the free-tier server is asleep.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| **Backend** | Python 3.11, Django 5.2, Django REST Framework, SimpleJWT, google-auth, django-filter, drf-spectacular (OpenAPI) |
| **Database** | PostgreSQL on [Neon](https://neon.tech) (SQLite locally) |
| **Media storage** | [Cloudinary](https://cloudinary.com) via django-cloudinary-storage (local disk in development) |
| **Static files** | WhiteNoise (compressed, cache-busted) |
| **Frontend** | React 19, Vite 7, React Router 7, Axios, Chart.js, react-hot-toast, lucide-react |
| **Styling** | Hand-written CSS with design tokens (custom properties), no UI framework |
| **Hosting** | API on [Render](https://render.com) (free web service), frontend on [Vercel](https://vercel.com) |
| **CI** | GitHub Actions: Django checks and tests, migration check, deploy checks, ESLint, production build |

---

## Architecture

```mermaid
flowchart LR
    U([Browser]) -->|HTTPS| V["Vercel<br/>React SPA (static)"]
    U -->|"REST + JWT<br/>/api/*"| R["Render<br/>Django + DRF<br/>(gunicorn + WhiteNoise)"]
    R -->|SQL over TLS| N[("Neon<br/>PostgreSQL")]
    R -->|"upload / URLs"| C[("Cloudinary<br/>product images")]
    U -.->|"image CDN"| C
```

- The **SPA** is static files on Vercel's CDN. It talks to the API using `VITE_BACKEND_URL`.
- The **API** is stateless: JWT access and refresh tokens, with a refresh token rotated on each use. CORS is restricted to the frontend's origin.
- **Google sign-in:** the browser gets an ID token from Google Identity Services; the API verifies its signature, audience and issuer with `google-auth`, then issues the same JWTs as a password login.
- **Images** are uploaded through the API to Cloudinary, and the API returns absolute CDN URLs that the browser loads directly.
- **Static admin assets** are served by WhiteNoise from the same Render service.

### Data model

```mermaid
erDiagram
    USER ||--o{ CATEGORY : owns
    USER ||--o{ PRODUCT : sells
    CATEGORY ||--o{ PRODUCT : groups
    PRODUCT ||--o{ PRODUCT_IMAGE : gallery
    USER ||--o{ CART_ITEM : has
    PRODUCT ||--o{ CART_ITEM : in
    USER ||--o{ ORDER : places
    ORDER ||--|{ ORDER_ITEM : contains
    PRODUCT ||--o{ ORDER_ITEM : "ordered as (PROTECT)"
    USER ||--o{ SELLER_INCOME : earns
    ORDER ||--o{ SELLER_INCOME : generates
```

`OrderItem` stores the **price paid** at checkout, and its product link uses `PROTECT`. A seller can't delete a product that has been ordered, so customers' order history never changes after the fact.

---

## API overview

Interactive docs are at **`/api/docs/`** (Swagger UI) and **`/api/redoc/`**, generated from the code with drf-spectacular.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health/` | Public | Liveness check (used for the wake-up ping) |
| `POST` | `/api/register/` | Public | Create a customer or seller account |
| `POST` | `/api/login/` | Public | Email + password → JWT access/refresh + user |
| `POST` | `/api/auth/google/` | Public | Google ID token (+ optional `role`) → JWT access/refresh + user; creates the account on first sign-in |
| `POST` | `/api/token/refresh/` | Public | Exchange a refresh token for a new access token |
| `GET` | `/api/me/` | User | Current user profile |
| `GET` | `/api/products/` | Public | List products. Filters: `search`, `category_name`, `min_price`, `max_price`, `in_stock`; ordering: `price`, `name`, `created_at`, `stock` |
| `GET` | `/api/products/{id}/` | Public | Product detail with gallery |
| `POST` / `PATCH` / `DELETE` | `/api/products/{id}/` | Seller (owner) | Create/update (multipart; `uploaded_images`, `remove_image_ids`) / delete |
| `GET` | `/api/products/my/` | Seller | The seller's own products (same filters) |
| `GET` | `/api/categories/public/` | Public | Category names with product counts (storefront filter) |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/categories/` | Seller | Manage own categories |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/cart/` | Customer | Cart lines (stock-validated) |
| `GET` | `/api/cart/summary/` | Customer | Subtotal, shipping, tax and total, exactly as checkout will charge |
| `POST` | `/api/orders/` | Customer | Checkout: locks stock, creates the order, clears the cart |
| `GET` | `/api/orders/` | User | Customer: own orders. Seller: orders containing their products |
| `GET` | `/api/orders/my/` | Seller | Orders with the seller's items, customer contact and seller share |
| `PATCH` | `/api/orders/{id}/mark_delivered/` | Seller | Mark the seller's items delivered and record income |
| `GET` | `/api/orders/income/?range=daily\|weekly\|monthly` | Seller | Income series plus today and lifetime totals |

Authenticated requests send `Authorization: Bearer <access token>`.

---

## Running locally

**Prerequisites:** Python 3.11+, Node 20+ (CI uses 22), npm.

### 1. Backend (Django API)

```bash
git clone https://github.com/tsegaeph/alx-project-nexus.git
cd alx-project-nexus

python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements-dev.txt

cp .env.example .env              # defaults work as-is for local dev (SQLite + local media)
python manage.py migrate
python manage.py seed_demo        # demo accounts + sample products (safe to re-run)
python manage.py runserver        # http://127.0.0.1:8000  (Swagger UI at /api/docs/)
```

### 2. Frontend (React app)

```bash
cd nexus-frontend
npm ci
cp .env.example .env.local        # VITE_BACKEND_URL=http://127.0.0.1:8000
npm run dev                       # http://localhost:5173
```

Sign in with the demo accounts above, or create your own. In development, a design-system preview is available at
`http://localhost:5173/styleguide`.

---

## Environment variables

### Backend (`.env`, see [`.env.example`](.env.example))

| Variable | Required in prod | Description |
| --- | :---: | --- |
| `SECRET_KEY` | ✅ | Django secret key. Render generates one from the blueprint. |
| `DEBUG` | ✅ | `False` in production. When `True`, localhost defaults apply and media is served locally. |
| `ALLOWED_HOSTS` | ✅ | Comma-separated hostnames. Render's own hostname is added automatically. |
| `DATABASE_URL` | ✅ | Neon connection string (`postgres://…?sslmode=require`). Falls back to SQLite if unset. |
| `CLOUDINARY_URL` | ✅ | `cloudinary://<key>:<secret>@<cloud-name>`. Falls back to local disk if unset. |
| `GOOGLE_CLIENT_ID` | | OAuth **Web** client ID from Google Cloud. Enables `POST /api/auth/google/` |
| `CORS_ALLOWED_ORIGINS` | ✅ | Frontend origin(s), e.g. `https://your-app.vercel.app` |
| `CSRF_TRUSTED_ORIGINS` | ✅ | Usually the same as above (needed for the Django admin) |
| `CORS_ALLOWED_ORIGIN_REGEXES` | | Optional, e.g. to allow Vercel preview deployments |
| `DJANGO_SUPERUSER_USERNAME` / `_EMAIL` / `_PASSWORD` | | If set, `build.sh` creates an admin user once |
| `SEED_DEMO` | | `True` to load demo accounts and products on deploy (idempotent) |

### Frontend (`nexus-frontend/.env.local`)

| Variable | Description |
| --- | --- |
| `VITE_BACKEND_URL` | Base URL of the API, without `/api` or a trailing slash, e.g. `https://your-api.onrender.com` |
| `VITE_GOOGLE_CLIENT_ID` | Same Google client ID; shows the "Sign in with Google" button when set |

---

## Testing & CI

```bash
python manage.py test                             # API test suite
python manage.py makemigrations --check --dry-run
cd nexus-frontend && npm run lint && npm run build
```

The 46 API tests cover authentication (including Google sign-in, with token verification mocked), role permissions, product ownership, image uploads and absolute URLs, stock validation and overselling, totals matching between cart and checkout, seller delivery and income, and the demo seeder.

GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)) runs all of the above, plus `manage.py check --deploy` with production settings, on every push and pull request.

---

## Deployment

The project is set up for free tiers: **Neon** (database), **Cloudinary** (images), **Render** (API) and **Vercel** (frontend).

1. **Neon:** create a project and copy the pooled connection string, which becomes `DATABASE_URL`.
2. **Cloudinary:** copy the `CLOUDINARY_URL` from the dashboard.
3. **Render (API):**
   - New → **Blueprint** → select this repo. [`render.yaml`](render.yaml) defines the web service: free plan, `./build.sh`, gunicorn, health check at `/api/health/`.
   - Fill in the `sync: false` variables: `DATABASE_URL`, `CLOUDINARY_URL`, `ALLOWED_HOSTS`, plus `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` (your Vercel URL), and optionally the superuser variables.
   - [`build.sh`](build.sh) installs dependencies, runs `collectstatic` and `migrate`, and optionally creates the superuser and seeds demo data.
4. **Google sign-in (optional):** in Google Cloud, set up the OAuth consent screen and create an OAuth **Web application** client. Add your Vercel URL and `http://localhost:5173` as *Authorized JavaScript origins* (no redirect URIs needed). Put the client ID in Render (`GOOGLE_CLIENT_ID`) and Vercel (`VITE_GOOGLE_CLIENT_ID`).
5. **Vercel (frontend):**
   - Import the repo with **Root Directory** set to `nexus-frontend`. Vite is auto-detected, and [`vercel.json`](nexus-frontend/vercel.json) handles SPA routing.
   - Set `VITE_BACKEND_URL` to the Render URL, then deploy.
6. Put the Vercel URL into Render's `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`, and redeploy the API.

---

## Project structure

```
alx-project-nexus/
├── config/                 # Django settings, URLs, health endpoint
├── accounts/               # Custom user model (customer/seller roles), register/login/me
├── products/               # Products, categories, gallery images, filters, demo seeder
├── orders/                 # Cart, checkout, orders, seller income, pricing.py
├── seed/                   # Demo product data + optimised images
├── build.sh · render.yaml  # Render build + blueprint
├── requirements*.txt
└── nexus-frontend/
    ├── vercel.json
    └── src/
        ├── api/            # Axios client with JWT refresh queue
        ├── context/        # AuthProvider, CartProvider
        ├── theme/          # Light/dark ThemeProvider
        ├── styles/         # Design tokens, base, UI component styles
        ├── components/
        │   ├── ui/         # Button, Field, Modal, Drawer, Badge, Skeleton, …
        │   ├── layout/     # Store header/footer, seller shell, route guards
        │   └── product/    # ProductCard, grid, stock badge
        ├── hooks/          # useQuery, useOverlay, useDebounced, …
        └── pages/          # landing, auth, store (shop/product/cart/orders), seller
```

---

## Engineering notes

A few decisions worth calling out:

- **One source of truth for money.** `orders/pricing.py` computes totals for both `GET /cart/summary/` and checkout, and a test asserts they match. The frontend never calculates prices on its own.
- **No overselling.** Checkout runs in a transaction and locks product rows with `select_for_update()`. Stock is reduced with `F()` expressions, and a conflict returns `409` with a readable message.
- **Order history can't change after the fact.** Order items keep the price paid, and ordered products are `PROTECT`ed from deletion.
- **Config from the environment.** One settings file reads every value from env vars, with safe local defaults. Production settings pass `check --deploy` (HSTS, secure cookies, SSL redirect behind Render's proxy).
- **Route-based code splitting.** Each page is lazy-loaded, so shoppers never download the seller dashboard or Chart.js.
- **Design system instead of a UI kit.** Colours, spacing, radius, shadows and motion are CSS custom properties with a light and a dark palette. Components are small and accessible.

---

## Author

**Tsega Ephrem Tilahun**
Software Engineering student, Addis Ababa University

Originally built as the capstone project for the **ALX ProDev Backend** program, then extended into a full-stack application.

Skills: Django · Django REST Framework · React · PostgreSQL · Node.js · Flutter
