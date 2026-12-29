# Role workflow test report

## Automated checks

| Check | Result | Evidence |
|---|---|---|
| Production build | Passed | `cd frontend && npm run build` completed, including client, SSR, and Nitro outputs. |
| Existing automated tests | Passed | `cd frontend && npm test -- --run`: 1 test file and 1 test passed. |
| Lint | Passed with warnings | `cd frontend && npm run lint`: 0 errors; 8 warnings remain in existing UI exports and two storefront hooks. |
| Full TypeScript check | Passed | `cd frontend && npx tsc --noEmit` completed without diagnostics after API-record access and route typing fixes. |

## Authenticated workflow evidence

No remote login or mutation was performed. Test credentials were not embedded in the source. The deployed backend and browser CORS/session behavior were not verified, so these flows are **Implemented but Unverified**:

- Admin panel gate requests `/auth/me`, checks `super_admin`, then loads live admin resources.
- Vendor panel gate requests `/auth/me`, checks `vendor` and `vendor_profile.status === approved`, then loads live vendor resources.
- Vendor registration, admin approval/rejection with reason, and vendor access after approval.
- Vendor product and image mutations, order fulfillment, review replies.
- Admin category/coupon/customer/order/return/review/report/settings actions.
- Customer catalog/cart/checkout/order workflows already present in the target.

Cross-vendor isolation, immediate suspension, inventory concurrency, idempotent orders, payment verification, and refund settlement require backend behavior and live accounts. They cannot be certified from frontend source or a successful bundle build.
