# Architecture and deployment notes

## Technology stack

The implementation follows the project guideline's recommended stack: React + Vite for the frontend and Node.js + Express for the backend API. SQL Server is the selected relational DBMS; the guideline permits any relational DBMS. The active API source is `backend/src`.

## Three-tier design

```mermaid
flowchart LR
    Browser[React + Vite client<br/>Customer / Staff / Owner views]
    API[Node.js + Express REST API<br/>authentication, authorization, validation, workflow]
    Driver[mssql driver]
    DB[(SQL Server<br/>LaundryGo relational database)]
    Mail[Configured email/SMS provider<br/>for password reset delivery]
    Browser -->|HTTPS / JSON + HttpOnly cookie| API
    API --> Driver --> DB
    API -. only reset codes .-> Mail
```

The UI is the presentation tier. Express route modules and JSON DTOs form the application/service boundary. The `mssql` driver connects the API to the existing LaundryGo schema. Frontend route guards improve navigation but do not replace server authorization: API middleware separately enforces customer, staff, or owner roles.

## Deployment diagram

```mermaid
flowchart TB
    User[Customer or shop workstation]
    Static[Static frontend hosting]
    Proxy[Same-origin reverse proxy / HTTPS ingress]
    ApiHost[Node.js + Express API host]
    Sql[(Managed or secured SQL Server)]
    User --> Static
    Static -->|/api requests| Proxy --> ApiHost --> Sql
```

This is the recommended production shape, not evidence of an existing deployment. No public URLs or hosting configuration were found in the project files. Keep frontend and API same-origin where possible for cookie sessions; if deployed cross-origin, explicitly configure credentialed CORS, cookie `SameSite=None; Secure`, CSRF defenses, and an allowlist of exact frontend origins. Do not use wildcard origins with credentials.

## Request and security boundaries

- The API issues an HttpOnly cookie; the React app includes credentials in API requests. Role middleware checks authorization on the server.
- Inactive users and changed security stamps invalidate an existing cookie on authenticated requests.
- The API validates inputs and uses parameterized SQL queries. Database constraints remain a separate integrity layer.
- Owner account operations and staff workflow actions write audit entries; order transitions append status history.
- Owner report, audit-log, and service-management endpoints use persisted SQL Server data. Some Owner dashboard and shop settings data still use local demonstration data.
- Password-reset codes are generated and hashed by the API, then sent through configured SMTP/Twilio providers. Credentials and reset-code pepper belong in `backend/.env` locally or the deployment secret store.
- Configure all secrets outside source control. Frontend build-time variables are public; server secrets must not use the `VITE_` prefix.
- Production must use HTTPS, a least-privilege SQL login, backups, monitoring, and tested restoration procedures.

## Scale discussion (10x growth)

The current single API and relational database are appropriate for a class project. At roughly 10x order volume, first measure API latency and SQL query plans; add indexes based on observed filters, bounded pagination, connection-pool/host capacity, structured logs and monitoring, and database backup/restore drills. Consider a queue for notification delivery only after synchronous work becomes a measured bottleneck. Preserve transaction boundaries and one-time token concurrency checks when scaling.

## Local configuration

Copy `backend/.env.example` to `backend/.env`, configure the SQL Server endpoint/database/login and unique secrets, then run `npm install` and `npm run dev` from `backend/`. The API requires the schema to exist already and does not apply EF migrations or create tables at startup. For the API database login, see `database/grant_laundrygo_api.sql`.
