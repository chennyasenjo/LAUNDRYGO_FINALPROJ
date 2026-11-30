# API and workflow reference

The active API is the Node.js/Express project in `backend/src`; it uses the `mssql` driver, SQL Server, HttpOnly cookie authentication, and Swagger UI in Development. Requests from Vite use the `/api` development proxy to port 5155.

## Endpoints

| Method and path | Access | Purpose |
|---|---|---|
| `GET /api/health` | Public | Liveness check |
| `GET /api/services`, `GET /api/add-ons` | Public | Active catalog |
| `POST /api/auth/register` | Public | Create customer account |
| `POST /api/auth/login` | Public | Authenticate and issue HttpOnly cookie |
| `POST /api/auth/password-reset/request` | Public, rate-limited | Request a reset code by email or SMS; generic response avoids account enumeration |
| `POST /api/auth/password-reset/complete` | Public, rate-limited | Verify a one-time code and replace the password; invalidates existing sessions |
| `GET /api/auth/me`, `POST /api/auth/logout` | Signed in | Current account and session end |
| `GET/PATCH /api/auth/customer/profile` | Customer | Read/update own profile |
| `GET /api/orders/mine` | Customer | Own orders and status history |
| `POST /api/orders` | Customer | Submit an online booking (one service per order) |
| `POST /api/orders/{orderCode}/pickup-qr` | Customer | Issue/retrieve the order's active one-time pickup token when ready |
| `GET /api/staff/orders` | Staff or Owner | Queue with status, search, and pagination filters |
| `GET /api/staff/orders/{orderCode}` | Staff or Owner | Order details and history |
| `POST /api/staff/orders/walk-in` | Staff or Owner | Record a counter booking against the active catalog |
| `POST /api/staff/orders/{orderCode}/accept` | Staff or Owner | Accept a pending booking |
| `POST /api/staff/orders/{orderCode}/reject` | Staff or Owner | Reject a pending booking with reason |
| `POST /api/staff/orders/{orderCode}/weight` | Staff or Owner | Record actual weight and final total |
| `POST /api/staff/orders/{orderCode}/confirm-payment` | Staff or Owner | Confirm payment |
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

## Online order flow

```mermaid
sequenceDiagram
    actor Customer
    participant UI as React customer UI
    participant API as Node.js/Express API
    participant DB as SQL Server
    actor Staff
    Customer->>UI: Choose one service, weight estimate, add-ons, time, payment method
    UI->>API: POST /api/orders (customer cookie)
    API->>DB: Validate catalog and write order, initial history, audit, staff notifications
    API-->>UI: 201 Created with order code and estimate
    Staff->>API: Accept/reject, record actual weight, confirm payment, advance stages
    API->>DB: Enforce valid transition; write history/audit/notifications
    Customer->>API: GET /api/orders/mine
    API-->>UI: Own order and status history
    Staff->>API: Redeem pickup token after ready
    API->>DB: Atomically consume token and release order once
```

## Walk-in path

Staff records the walk-in customer's name and optional phone, selects one active service, enters estimated weight/payment method/notes, and submits to `POST /api/staff/orders/walk-in`. The order is attributed to the authenticated staff member, stored with source `walk_in`, and receives an initial history event and audit entry. No customer account is created by this workflow. Final weight and lifecycle handling continue through the same staff queue.

## Important implementation boundaries

- Password reset is mapped to the active SQL Server API. Configure SMTP/Twilio delivery and a random 32+ byte `PASSWORD_RESET_CODE_PEPPER` in `backend/.env`; unconfigured delivery returns a graceful 503.
- The Reports screen uses the Owner report endpoint. Other Owner/Admin pages, including dashboards, service editor, shop settings, and audit-log screen, still need to be connected to persisted API data as shown in the traceability checklist.
- The customer sees a one-time QR and a manual-token fallback. Staff scans with the camera or enters the token; server-side redemption remains one-time and role-restricted.
- Owner bootstrap secrets belong in `backend/.env` or deployment environment variables; never put them in a `VITE_` variable.
