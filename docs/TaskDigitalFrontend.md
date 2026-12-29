# Digital V1 | Customer accounts, checkout and staff sales


**Customer outcome** — One global account works across shops. Customers can browse freely, return to their cart after login, place an order and see their own purchases. Staff see only information relevant to their shop.

**Scope** — React, Vite, JavaScript, Axios, TanStack Query and existing Khmer/English translations. Preserve the current UI, dark mode, mobile layout, zoom and printing. Leave backend code, database, environment files, secrets and unrelated modules untouched. Do not commit, push, deploy or use production customer data.

## 1. Confirm API contracts before changing requests

The starting point is [main at c500bed]. Inspect the working branch for newer implementations. Compare the routes below with the actual backend OpenAPI document or authorized local backend source. Record the method, path, authentication, CSRF header, payload, response envelope and error codes for each operation.

| Area | Existing frontend or proposed operation | Implementation decision |
|---|---|---|
| Staff login | `src/global/feature/auth/GlobalLogin.jsx` routes to `/admin` | Keep staff and customer authentication separate |
| Customer identity | Register, login, current profile, CSRF recovery, logout, edit profile, change password | Confirm paths and cookie behavior before wiring |
| Storefront | Existing `POST /api/orders` | Confirm customer checkout path, shop identifier, referral and guest policy |
| Staff sales | Both modes currently use `/api/orders?type=pos` | Verify proposed `POST /api/pos/orders` and `POST /api/online/orders` separately |
| Payments | Additional payment for an existing order | Verify amount semantics, permissions, idempotency and response |
| Customers and receipts | My orders, order detail, receipt, shop customer list and detail | Require server-enforced ownership and shop scope |

- [ ] Trace `src/api/endpoints.js`, `src/services/orderService.js` and `src/queries/orders/useOrderQueries.js`. Identify all callers before replacing shared behavior.
- [ ] Keep proposed URLs out of live requests until verified. If a contract is missing, report the exact gap, test the UI with isolated fixtures and continue independent work. Never fall back from a rejected request to a less restricted endpoint.

## 2. Separate customer and staff sessions

- [ ] Keep the staff interceptor in `src/api/interceptors.js` scoped to staff. Add a dedicated customer Axios instance using the configured API origin and `withCredentials: true`. Never attach the staff Bearer token to customer calls. Keep public requests independent of staff credentials.
- [ ] Add customer auth state alongside `AdminAuthContext` in `src/App.jsx`. Distinguish loading, signed out, signed in and temporarily unavailable. Restore the session once on startup using the verified profile and CSRF recovery flow. Deduplicate concurrent initialization.
- [ ] Read `data`, `csrfToken` and `expiresAt` from the login response. Keep CSRF in memory and send it only to the trusted API using the documented header on protected POST, PUT, PATCH and DELETE requests. Never put tokens in URLs, logs or persistent browser storage.
- [ ] Treat the planned 24-hour expiry as a backend contract to verify. Use the server timestamp for UI only. Check HttpOnly, Secure in production, SameSite and Cache-Control no-store in local browser tests. Report backend discrepancies. Do not cache private responses in a service worker or persisted query cache.
- [ ] On customer 401, clear only customer state and private queries. Handle 403 as denied access or a documented CSRF error. Respect Retry-After on 429. Never automatically replay checkout or payment mutations.
- [ ] Call server logout, clear customer state, cancel private queries and prevent stale responses from repopulating the next account. If logout fails, explain that the server session may still be active. Verify previous-device invalidation after a second login.

## 3. Build the customer experience

- [ ] Add a compact account menu to `src/client/components/layout/Header.jsx`. Show Login and Register when signed out. Show My Profile, My Orders, Change Password and Logout when signed in.
- [ ] Use customer-specific routes or dialogs in `src/routes/AppRouter.jsx`. Preserve staff routes, shop validation and existing referral handling. Avoid collisions with `/:shop_code`. Accept only validated internal return destinations.
- [ ] Normalize email consistently with the backend. Keep passwords out of persisted state. Show translated inline errors, loading indicators and accessible keyboard controls. Support the existing customer fields and only submit editable fields allowed by the API.
- [ ] Preserve browsing and cart access before login. Keep existing guest checkout if supported. If authentication is required, reopen the same shop cart after login without automatically placing an order. Retain item IDs and quantities, revalidate prices and stock, and prevent cart mixing across shops or accounts.
- [ ] Prefill available name, phone and address from the profile. Let customers change delivery information for this order without silently changing their profile.

## 4. Fix checkout and order history

Start in `src/context/CartContext.jsx`, `src/client/features/cart/components/CartDrawer.jsx` and the order mutation hook.

- [ ] Use separate request builders for storefront, staff Online and POS. Send only documented fields. Preserve the validated shop identifier and supported referral. Do not infer a customer account from a phone number.
- [ ] Submit product IDs, quantities and required delivery information. Use server totals and payment status for the final receipt. Remove client price overrides and automatic status correction from the new flows. Trace the current follow-up `updateStatuses` call before changing shared behavior.
- [ ] Disable duplicate submissions while pending. Use the documented idempotency key if available. Preserve the cart on failure. If the response is ambiguous, reconcile with order history before offering another submission.
- [ ] Display the confirmed order number and receipt. Replace persistent `client_receipt_*` customer data with authorized receipt retrieval. Keep printing functional after refresh. If no authorized receipt endpoint exists, report the dependency and avoid exposing private order data.
- [ ] Build paginated My Orders and order detail with shop name, order number, items, totals, delivery status and payment status. Scope query keys by customer and applicable shop. Handle unavailable legacy values without inventing a method, status or amount.

## 5. Update staff POS and Online sales

Inspect `src/admin/features/SalesForm/pages/AdminSaleForm.jsx` and `src/admin/features/SalesForm/hooks/useSalesForm.js`.

| Behavior | POS | Online |
|---|---|---|
| Fulfillment | In store | Delivery |
| Customer phone | Optional | Required |
| Address and provider | Hidden and omitted | Required |
| Delivery fee | Zero | Server-confirmed |

- [ ] Retain the Online/POS toggle. No fulfillment dropdown or pickup in V1. Clear irrelevant delivery values when changing modes. Route each mode to its verified API.
- [ ] Remove hardcoded Paid and Completed values. Keep a clean cart with Checkout and Checkout & Print. Open a shared payment dialog with cash, KHQR, bank transfer, received amount, exact amount, remaining and cash change.
- [ ] Require authorized manual confirmation before recording money received. Selecting KHQR alone never confirms payment. Allow unpaid orders according to the API. Use decimal-safe arithmetic, current currency settings and server-confirmed results.
- [ ] For additional payments send only the new amount. Respect the single-method rule for previously paid orders. Prevent overpayment and disable payment for cancelled or fully paid orders. Refetch the order after success.
- [ ] Clear the cart only after confirmed creation. On print failure offer reprint using the saved order. Preserve existing receipt, barcode scanning and printer behavior.

## 6. Add shop customer management where supported

- [ ] Show Customers only to permitted staff. Implement server-side search and pagination for authorized shop customers. Display only permitted contact information, shop order count, amount paid and last order date. Separate totals by currency unless the API supplies converted totals.
- [ ] Open a read-only detail view of the customer's orders for the active shop. Never retrieve a global directory and filter it in the browser. Do not expose global password reset, account blocking or deletion to shop staff.
- [ ] If shop-scoped endpoints are unavailable, keep the menu disabled or hidden and document the missing operations. Do not substitute the staff Users API.

## 7. Acceptance tests

Use synthetic customers A and B, two shops and a permitted staff account. Run automated tests with mocks or an isolated development backend. Record each result as PASS, FAIL, BLOCKED or NOT VERIFIED.

| Scenario | Expected result |
|---|---|
| Customer login and reload | Profile and CSRF recover without staff credentials or a redirect loop |
| Customer logout while staff is signed in | Staff session remains usable. Customer data disappears |
| Customer B uses the same browser after A | A's profile, orders and receipts never appear |
| Customer buys from two shops | One account sees its own purchases. Each shop sees only its own data |
| Missing CSRF, expired session or rate limit | Correct error handling with no duplicate write |
| Cart requires login | Shop, referral and quantities survive. Checkout resumes once |
| POS and Online | Correct endpoints and allowed fields with no stale delivery information |
| Total 40.50, paid 20.00 | Partial, remaining 20.50 |
| Additional payment 20.50 | Paid, remaining 0.00 |
| Cash 50.00 for total 40.50 | Applied 40.50, change 9.50 |
| Double-click, timeout or printer error | No automatic second order or payment. Reprint uses existing order |
| Khmer and English, mobile and desktop | Labels, errors, modal focus, zoom and receipt actions remain usable |

Run `npm run` to check scripts. Run `npm run lint`, `npm run build`, `npm run test:orders`, `npm run test:referral`, `npm run test:shop-validation` and new customer tests where available. Explain any skipped checks. Mock results alone do not verify server authorization.

## Final handoff

Report changed files, verified API mappings, tests and outcomes, remaining backend dependencies and a short local QA walkthrough. Distinguish implemented features from blocked ones. Do not include secrets or real customer information.
