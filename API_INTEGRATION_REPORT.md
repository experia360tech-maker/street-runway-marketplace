# API integration report

## Configuration and client

`frontend/src/lib/api.ts` reads `VITE_API_URL` as a backend origin and appends `/api/v1`. Bearer tokens are kept by panel; API errors are surfaced; 204 and multipart responses are handled. The local environment uses `https://modora-api.onrender.com`; `frontend/.env.example` documents the variable without credentials.

## Endpoint coverage

| Area | Methods and paths integrated |
|---|---|
| Health and authentication | `GET /health`, `POST /auth/login`, `POST /auth/register`, `POST /auth/vendor/register`, `GET /auth/me`, `POST /auth/logout`, email verification resend/verify, forgot/reset password |
| Customer profile | `PUT /profile`, `PUT /profile/password` |
| Public catalog | `GET /categories`, category detail, products, product detail, product reviews, related and personal recommendations, latest arrivals, images |
| Cart and checkout | cart read/clear/add/update/remove/merge; checkout preview; order creation |
| Customer account | address read/create/update/delete/default; order list/detail/cancel/invoice; wishlist list/IDs/add/remove/move-to-cart; recently viewed; returns; review eligible/mine/create/update/delete |
| Vendor | dashboard; products CRUD; product image upload/delete/set-primary; orders/counts/detail/status; reviews/reply/remove reply |
| Admin | dashboard; vendors list/detail/approve/reject; products list/detail/update/delete/approve/reject; categories CRUD; coupons CRUD; customers list/detail/status; orders, invoice, payment, vendor fulfillment; returns; reviews moderation; six reports; latest-arrivals settings |

Admin and vendor pages now expose role-specific live mutation forms. Data remains API-owned; the UI does not claim success until a request returns successfully. User-facing validation is supplemented by server validation. CSV export uses the backend report response. The API client wrappers cover more routes than the visible workflow controls; account pages retain an API action surface for secondary customer operations.

## Backend dependencies and limits

The target repository has no Laravel source, schema, migrations, or database models. Per `frontend/AGENTS.md`, database migrations must not be added here. The connected API contract does not define vendor suspension/reactivation, vendor business-profile edits, private verification document storage, commission ledger, payout records, payment-provider verification, or configurable shipping/tax/commission settings. These features are not represented as working.

No deployed API request or authenticated workflow was run. CORS, production response envelopes, actual role claims, and write permissions remain unverified. Report downloads and invoice opening depend on the backend returning CSV/HTML content types as documented.
