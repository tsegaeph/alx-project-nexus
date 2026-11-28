# Nexus frontend

React 19 + Vite single-page app for [Nexus](../README.md): storefront, cart/checkout and seller dashboard.

```bash
npm ci
cp .env.example .env.local   # VITE_BACKEND_URL=http://127.0.0.1:8000
npm run dev                  # http://localhost:5173
npm run lint
npm run build                # outputs dist/ (deployed to Vercel, see vercel.json)
```

- `src/styles/tokens.css`: design tokens (colours, spacing, radius, shadows, motion) with light and dark palettes
- `src/components/ui/`: accessible building blocks (Button, Field, Modal, Drawer, …)
- `src/context/`: auth and cart state
- `/styleguide` (dev only): live preview of the design system

See the [root README](../README.md) for architecture, API and deployment.
