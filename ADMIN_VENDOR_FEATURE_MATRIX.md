# Admin and vendor feature matrix

Reference: `prernaingale501-bit/bandrastreet` default branch, including `src/portal/AdminPortal.tsx`, `src/portal/VendorPortal.tsx`, `PanelShell.tsx`, `common.tsx`, `VendorApplications.tsx`, API/session/normalization/profile files, `API_COVERAGE.md`, `MARKETPLACE_AUDIT.md`, and `QA_REPORT.md`.

Target: this workspace's React + TypeScript + TanStack Start frontend. The only backend connection configured here is the external Modora API v1. There is no backend source or database schema in this repository. `frontend/AGENTS.md` also prohibits local database migration edits.

| Reference feature | Target implementation | Status |
|---|---|---|
| Admin login and role verification | Login panel selector; admin workspace calls `/auth/me` and requires `super_admin` | Implemented but Unverified |
| Live admin dashboard and date range | `/admin/dashboard` request with presets/custom `from` and `to`; API response displayed | Implemented but Unverified |
| Vendor applications, approval and rejection reason | `/admin/vendors`; approve/reject actions call API, rejection requires a reason | Implemented but Unverified |
| Vendor suspension/reactivation | No corresponding API route in supplied contract | Blocked |
| Product moderation | `/admin/products`, approve/reject endpoints; rejection requires a reason; catalog price/stock/active update form | Implemented but Unverified |
| Categories and subcategories | Category create/update/delete API actions, parent ID and active flag; API controls dependency validation | Implemented but Unverified |
| Customer records and account status | `/admin/customers` and active-status endpoint | Implemented but Unverified |
| Order fulfillment and payment status | Admin order list, payment status and vendor-order status endpoints; authenticated invoice request | Implemented but Unverified |
| Coupons and promotion configuration | Create/edit coupon terms, enable/disable and delete; backend validates checkout coupons | Implemented but Unverified |
| Returns and refunds | Admin return status/reference/restock action | Implemented but Unverified |
| Review moderation | Status and delete actions | Implemented but Unverified |
| CSV reports | Sales/vendor/product/customer/inventory/coupon export requests | Implemented but Unverified |
| Latest arrivals setting | Read and update `duration_days` | Implemented but Unverified |
| Vendor onboarding | Registration sends documented owner/business/contact/address/tax fields | Implemented but Unverified |
| Vendor application status | Workspace checks `/auth/me`; non-approved vendor is held at status gate | Implemented but Unverified |
| Vendor product create/edit/delete, options and inventory | Product create and update/delete actions use vendor API; variants are separate records with shared group | Implemented but Unverified |
| Vendor image upload, primary image and removal | Multipart image upload and image-specific API actions | Implemented but Unverified |
| Vendor dashboard | Live dashboard API; figures are whatever the backend returns | Implemented but Unverified |
| Vendor assigned orders and fulfillment | Vendor orders API and status/tracking/carrier/reason mutation | Implemented but Unverified |
| Vendor review replies | Reply and remove-reply endpoints | Implemented but Unverified |
| Vendor business profile editing | Only general `/profile` fields are documented; no vendor business-profile update route | Blocked |
| Vendor earnings, commission ledger, payout history | Backend contract has no payout/commission ledger endpoints; dashboard documentation explicitly says delivered subtotals are not vendor payouts | Blocked |
| Vendor verification document uploads | Registration API has no document fields or private document storage contract | Blocked |
| Cross-panel persistence and access control | Requests use the API bearer token; workspace gate rechecks role/status and backend remains authoritative | Implemented but Unverified |
| Existing storefront and customer flow | Existing layout/brand retained; catalog, cart and checkout continue using the API integration | Implemented but Unverified |

“Implemented but Unverified” means the frontend calls the documented endpoint but no authenticated live end-to-end run was possible in this audit. It does not claim that the remote service is online or that its CORS configuration is correct.
