# API and workflow reference

The active API is the .NET 8 project `backend/LaundryGo.Api`; it uses EF Core SQL Server, cookie authentication, and Swagger ins Development. Requests from Vite use the `/api` development proxy.

## Endpoints

| Method and path | Access | Purpose |
|---|---|---|
| `GET /api/health` | Public | Liveness check |
| `GET /api/services`, `GET /api/add-ons` | Public | Active catalog, including add-on descriptions |
| `POST /api/auth/register` | Public | Create customer account |
| `POST /api/auth/login` | Public | Authenticate and issue HttpOnly cookie |
| `POST /api/auth/password-reset/request` | Public, rate-limited | Email a reset code to a registered Gmail address |
| `POST /api/auth/password-reset/verify` | Public, rate-limited | Check the stored email code and return a short-lived protected verification proof |
| `POST /api/auth/password-reset/complete` | Public, rate-limited | Require the verification proof, replace the password, and consume the reset record |
| `GET /api/auth/me`, `POST /api/auth/logout` | Signed in | Current account and session end |
| `GET/PATCH /api/auth/customer/profile` | Customer | Read/update own profile |
| `GET /api/orders/mine` | Customer | Own orders and status history |
| `POST /api/orders` | Customer | Submit an online booking (one service per order); server validates Manila shop hours/closures, same-day cutoff, 15-day window, and configured daily capacity |
| `POST /api/orders/{orderCode}/payments/gcash-reference` | Customer | Save or update a pending GCash reference; payment stays pending for staff/admin review, and references confirmed on another order are rejected |
| `POST /api/orders/{orderCode}/payments/gcash-sandbox` | Customer, Development only | Complete a customer-owned GCash demo payment; confirm payment and advance the order to washing |
| `POST /api/orders/{orderCode}/pickup-qr` | Customer | Issue/retrieve the order's active one-time pickup token when ready |
| `GET /api/shop-settings` | Public | Shop payment details, including the configured GCash QR image URL |
| `GET/PUT /api/admin/shop-settings` | Owner | Read/save shop details and GCash account/QR image URL |
| `GET /api/staff/orders` | Staff or Owner | Queue with status, search, and pagination filters |
| `GET /api/staff/add-ons` | Staff or Owner | Read the full add-on catalog, including inactive items |
| `GET /api/staff/orders/{orderCode}` | Staff or Owner | Order details and history |
| `POST /api/staff/orders/walk-in` | Staff or Owner | Record a counter booking against the active catalog |
| `POST /api/staff/orders/{orderCode}/accept` | Staff or Owner | Accept a pending booking |
| `POST /api/staff/orders/{orderCode}/reject` | Staff or Owner | Reject a pending booking with reason |
| `POST /api/staff/orders/{orderCode}/weight` | Staff or Owner | Record actual weight (greater than 0 and no more than 50 kg) and final total |
| `POST /api/staff/orders/{orderCode}/confirm-payment` | Staff or Owner | Confirm payment (staff require the `confirmPayments` permission), advance the order to washing, and attempt a Digital GCash Receipt by SMTP for real GCash payments |
| `POST /api/staff/orders/{orderCode}/advance` | Staff or Owner | Move order through processing lifecycle |
| `POST /api/staff/pickup/redeem` | Staff or Owner | Validate and consume one-time pickup token |
| `GET /api/notifications/mine` | Signed in | Read own notifications |
| `PATCH /api/notifications/{id}/read`, `POST /api/notifications/read-all` | Signed in | Update own notification read state |
| `POST /api/auth/owner/setup` | Public + server bootstrap key | First-owner bootstrap only; server checks configured secret and existing owner |
| `GET /api/owner/accounts`, `POST /api/owner/staff` | Owner | List managed accounts/create staff |
| `PATCH /api/owner/accounts/{id}/role`, `PATCH /api/owner/accounts/{id}/active` | Owner | Change role or active state |
| `POST /api/owner/accounts/{id}/reset-password` | Owner | Reset a managed account password |
| `GET /api/owner/reports?from=YYYY-MM-DD&to=YYYY-MM-DD` | Owner | Persisted order/revenue/status report, daily buckets, and report order export rows (maximum 366 days) |
| `GET /api/owner/audit-logs` | Owner | Paginated audit summaries with optional search, action, date filters; raw audit JSON is not returned |
| `GET /api/owner/services` | Owner | List service configuration |
| `POST /api/owner/services` | Owner | Create a service using existing catalog fields |
| `PATCH /api/owner/services/{id}` | Owner | Update service name, description, price, or turnaround |
| `PATCH /api/owner/services/{id}/active` | Owner | Activate/deactivate while preserving existing order history |
| `DELETE /api/owner/services/{id}` | Owner | Delete only if no historical order references the service |
| `GET /api/owner/add-ons` | Owner | List all add-ons and their active state |
| `POST /api/owner/add-ons` | Owner | Create an add-on with name, description, per-load price, and active state |
| `PATCH /api/owner/add-ons/{id}` | Owner | Update add-on details and active state |
| `PATCH /api/owner/add-ons/{id}/active` | Owner | Activate or deactivate an add-on |

## Online order flow

```mermaid
sequenceDiagram
    actor Customer
    participant UI as React customer UI
    participant API as ASP.NET API
    participant DB as SQL Server
    actor Staff
    Customer->>UI: Choose one service, weight estimate, add-ons, time, payment method
    UI->>API: POST /api/orders (customer cookie)
    API->>DB: Validate catalog and write order, initial history, audit, staff notifications
    API-->>UI: 201 Created with order code and estimate
    Staff->>API: Accept/reject and record actual weight
    Customer->>API: Complete sandbox GCash payment in Development, or submit a real reference
    Staff->>API: Confirm submitted GCash reference
    API->>DB: Commit payment and weighed → paid → washing history, audit, and notifications
    API->>API: Attempt SMTP receipt only for real GCash payments
    Staff->>API: Advance washing, drying, and folding stages
    Customer->>API: GET /api/orders/mine
    API-->>UI: Own order and status history
    Staff->>API: Redeem pickup token after ready
    API->>DB: Atomically consume token and release order once
```

## Walk-in path

Staff records the walk-in customer's name and optional phone, selects one active service, enters estimated weight/payment method/notes, and submits to `POST /api/staff/orders/walk-in`. The order is attributed to the authenticated staff member, stored with source `walk_in`, and receives an initial history event and audit entry. No customer account is created by this workflow. Final weight and lifecycle handling continue through the same staff queue.

## Important implementation boundaries

- Password reset is email-only through SMTP. The UI verifies the emailed code before opening the new-password modal; the API binds a short-lived protected proof to the active reset record. The 10-minute expiry, 60-second resend cooldown, five-attempt limit, and IP rate limit remain enforced. Configure SMTP credentials and a random 32+ byte `PasswordReset:CodePepper` in user-secrets/environment; unconfigured delivery returns a graceful 503.
- GCash reference submissions stay pending until staff confirms them. A successful confirmation records both `paid` and `washing` history transitions atomically; the Development-only sandbox endpoint uses a `DEMO-` reference, refuses to override an unverified real reference, never performs a real transfer, and does not send a receipt email. For real GCash payments, the Digital GCash Receipt is attempted after commit; delivery failures are logged and returned as a response warning without reversing the confirmed payment.
- Online booking validation uses the shop's Manila date/time, a 15-calendar-day window including today, configured opening hours and closures, the same-day cutoff, and `OrdersPerDay` when configured. Daily-cap checks are serialized per shop date; rejected orders do not consume capacity.
- Confirmed GCash references are normalized to uppercase and unique across orders. Staff payment confirmation is denied with 403 when `confirmPayments` is disabled; owners retain access.
- The Reports screen uses the Owner report endpoint. Other Owner/Admin pages, including dashboards, service editor, shop settings, and audit-log screen, still need to be connected to persisted API data as shown in the traceability checklist.
- The customer sees a one-time QR and a manual-token fallback. Staff scans with the camera or enters the token; server-side redemption remains one-time and role-restricted.
- Owner bootstrap secrets belong in API user-secrets/deployment variables; never put them in a `VITE_` variable.
