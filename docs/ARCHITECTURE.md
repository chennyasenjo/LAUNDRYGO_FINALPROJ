# Architecture and deployment notes

## Three-tier design

```mermaid
flowchart LR
    Browser[React + Vite client<br/>Customer / Staff / Owner views]
    API[ASP.NET Core 8 REST API<br/>authentication, authorization, validation, workflow]
    EF[EF Core SQL Server provider]
    DB[(SQL Server<br/>LaundryGo relational database)]
    Mail[Configured email/SMS provider<br/>for password reset delivery]
    Browser -->|HTTPS / JSON + HttpOnly cookie| API
    API --> EF --> DB
    API -. only reset codes .-> Mail
```

The UI is the presentation tier. Endpoint groups and DTOs form the application/service boundary. `LaundryGoDbContext` and SQL Server form the persistence tier. Frontend route guards improve navigation but do not replace server authorization: API endpoint groups separately enforce customer, staff, or owner roles.

## Deployment diagram

```mermaid
flowchart TB
    User[Customer or shop workstation]
    Static[Static frontend hosting]
    Proxy[Same-origin reverse proxy / HTTPS ingress]
    ApiHost[.NET 8 API host]
    Sql[(Managed or secured SQL Server)]
    User --> Static
    Static -->|/api requests| Proxy --> ApiHost --> Sql
```

This is the recommended production shape, not evidence of an existing deployment. No public URLs or hosting configuration were found in the project files. Keep frontend and API same-origin where possible for cookie sessions; if deployed cross-origin, explicitly configure credentialed CORS, cookie `SameSite=None; Secure`, CSRF defenses, and an allowlist of exact frontend origins. Do not use wildcard origins with credentials.

## Request and security boundaries

- The API issues an HttpOnly cookie; the React app includes credentials in API requests. Role claims are checked by server policies.
- Inactive users and changed security stamps invalidate an existing cookie during principal validation.
- EF Core parameterizes database operations. Input validation and database constraints provide separate checks.
- Owner account operations and staff workflow actions write audit entries; order transitions also append status history.
- Owner-only report, audit-log read, and service-management endpoints use persisted SQL Server data. The Service Prices and Audit Log screens remain to be connected to those endpoints.
- Password reset codes are generated and hashed by the API, then sent by SMTP to registered Gmail addresses. The API returns a time-limited protected proof only after code verification; completion also checks the active reset record. SMTP credentials and the reset-code pepper belong in user-secrets or the deployment secret store.
- Configure all secrets outside source control. Frontend build-time variables are public; server secrets must not use the `VITE_` prefix.
- Production must use HTTPS, a least-privilege SQL account, backups, monitoring, and tested restoration procedures.

## Scale discussion (10x growth)

The current single API and relational database are appropriate for a class project. At roughly 10x order volume, first measure API latency and SQL query plans; add indexes based on observed filters, bounded pagination, connection-pool/host capacity, structured logs and monitoring, and database backup/restore drills. Consider a queue for notification delivery only after synchronous work becomes a measured bottleneck. Preserve transaction boundaries and one-time token concurrency checks when scaling.

## Repository source of truth

The intended backend is `backend/LaundryGo.Api` (.NET 8 / EF Core / SQL Server). Git also contains a legacy path named `backend/LaundryGo.API`, differing only by capitalization. This is unsafe on case-insensitive Windows filesystems and ambiguous on Linux. The checked-in root README now documents the intended lowercase-casing path; a repository-level case-only rename/removal still needs careful staging and review because Windows may merge both paths.
