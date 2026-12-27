# Bechedaw Server

Express API for Bechedaw.com. Auth tokens are Better Auth JWTs verified with `jose` against `AUTH_JWKS_URL`; data lives in MongoDB via the singleton in `src/config/db.js`.

## Run

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` and fill in the values first.

## API

All routes below are mounted under `/api` unless noted. Authenticated routes require `Authorization: Bearer <token>`.

| Method | Path | Access |
| --- | --- | --- |
| GET | `/health` | public |
| GET | `/api/users/me` (alias `/api/users/profile`) | authenticated |
| PATCH | `/api/users/me` (alias `/api/users/profile`) | authenticated |
| GET | `/api/users/me/role` (alias `/api/users/role`) | authenticated |
| GET | `/api/categories` | public |
| GET | `/api/categories/:id` | public |
| POST / PATCH / DELETE | `/api/categories[/:id]` | admin |
| GET | `/api/listings?search=&categoryId=&status=&minPrice=&maxPrice=&sort=` | public |
| GET | `/api/listings/:id` | public |
| POST | `/api/listings` | approved seller |
| PATCH / PUT / DELETE | `/api/listings/:id` | listing owner or admin |
| POST | `/api/seller-applications` | authenticated |
| GET | `/api/seller-applications/mine` | authenticated |
| GET | `/api/seller-applications` | admin |
| PATCH / POST | `/api/seller-applications/:id/approve` | admin |
| PATCH / POST | `/api/seller-applications/:id/reject` | admin |
| POST | `/api/payments/checkout-session` (alias `/payments/checkout-session`) | authenticated |
| POST | `/api/payments/checkout-verify` (alias `/payments/checkout-verify`) | authenticated |

Payments use Stripe Checkout without webhooks: create a session with `checkout-session` (`{ listingId }` or `{ amount }`), then confirm on the success page with `checkout-verify` (`{ sessionId }`).

Approving a seller application sets the user role to `seller`; rejecting records the reason and does not change the role.
