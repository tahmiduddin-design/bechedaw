# Bechedaw.com — Client (Next.js)

The Bechedaw.com web app: a marketplace UI built with Next.js (App
Router, JavaScript) and Tailwind CSS. It contains **only** presentation
and Better Auth — business APIs live in the Express server (`../app`),
reached via `NEXT_PUBLIC_API_URL`.

## Tech stack

- **Next.js 16** (App Router, JavaScript, React 19)
- **Tailwind CSS v4** + shadcn-style UI primitives (`src/components/ui`)
- **Better Auth** — email/password + Google OAuth, JWT plugin (`jwt()` +
  `jwtClient()`), MongoDB adapter with a singleton `MongoClient`
- **Framer Motion** animations, **next-themes** dark/light mode,
  **Sonner** toasts, **Lucide** icons
- **Stripe Checkout** redirect flow (session created and verified by
  Express; no webhooks)

## Features

- Home: hero, latest active listings and categories from the API,
  "How Bechedaw.com Works", seller call-to-action
- Browse Listings (`/browse`): search, category filter and price/latest
  sorting against `GET /api/listings`, with loading skeletons
- Listing details (`/listings/[id]`): photos, seller info, and Buy Now
  via `POST /api/payments/checkout-session`; the success page confirms
  with `POST /api/payments/checkout-verify`
- Seller application (`/seller/apply`): any signed-in user can apply;
  an admin approves or rejects it
- Role dashboards with sidebar layout:
  - Customer: overview (`GET /api/users/me`), profile settings
    (`PATCH /api/users/profile`), link to apply as a seller
  - Seller: overview, my listings (create/delete), add listing,
    seller application status, profile settings
  - Admin: overview counts, category CRUD, listing management,
    seller application approve/reject, profile settings
- Sign-up with validated password, optional profile image URL, and a
  **customer/seller-only** role select (never `admin`; the stored
  seller signup role is `vendor` for compatibility and is presented
  as “Seller” in the UI)

## Environment variables

Copy `.env.example` to `.env.local` and fill in real values (never
commit secrets). Required variable names:

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string (same DB as the server) |
| `MONGODB_DB_NAME` | Database name (optional; defaults to the URI's DB) |
| `MONGODB_USE_TRANSACTIONS` | `true` only on replica sets/Atlas |
| `BETTER_AUTH_SECRET` | Better Auth secret (≥ 32 chars) |
| `BETTER_AUTH_URL` | Public base URL of this app (JWT issuer/audience) |
| `NEXT_PUBLIC_BETTER_AUTH_URL` | Base URL used by the auth client |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials |
| `NEXT_PUBLIC_API_URL` | Express API base URL (e.g. `http://localhost:8000`) |

The Stripe keys are **server-only** (in `../app/.env`); this client
never sees them.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in real values
npm run dev                  # http://localhost:3000
```

Recommended: run the Express server first (`../app`), then this client.

## Scripts

```bash
npm run dev     # development server
npm run build   # production build
npm run start   # serve the production build
npm run lint    # ESLint
```

## Notes

- **JWT flow**: authenticated calls mint a short-lived JWT via
  `authClient.token()` (Better Auth JWT plugin) and send it as a
  Bearer token to Express, which verifies it with `jose` against the
  `/api/auth/jwks` endpoint and re-reads the user from MongoDB on
  every request. See `../app/README.md` for details.
- **No business routes here**: the only API route in this app is
  `/api/auth/[...all]` (Better Auth). Categories, listings, users,
  seller applications and payments are all Express endpoints.
