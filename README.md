# LaundryGo

LaundryGo is a QR-assisted laundry booking and shop workflow application. Its technology stack follows the project guideline: **React + Vite**, **Node.js + Express**, and a relational database. This project uses SQL Server, which is permitted by the guideline's “any relational DBMS” option.

## Run locally

Prerequisites: Node.js 22.13 or later, npm, and SQL Server. The Express API runs from `backend/`.

1. Create a local API environment file:

   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```

   Edit `backend/.env` with your SQL Server instance, database, SQL-auth login/password, and separate random secrets of at least 32 characters. Never commit `.env`. If SQL Server is currently in Windows-only authentication mode, enable SQL Server and Windows Authentication (mixed mode), restart the SQL Server service, then run `database/grant_laundrygo_api.sql` in SSMS after replacing its password placeholder with the same strong password used in `.env`. The script creates a limited API login and grants permissions only to the LaundryGo tables it uses. You may use another SQL login if it has the required table permissions.

   For a named instance, enable TCP/IP. If SQL Server Browser is unavailable, configure a fixed TCP port under **SQL Server Configuration Manager → SQL Server Network Configuration → Protocols for `<instance>` → TCP/IP → IP Addresses → IPAll**. Clear **TCP Dynamic Ports**, set **TCP Port**, restart that SQL Server instance, and put the same port in `DB_PORT`. When `DB_PORT` is set, the API connects directly and ignores `DB_INSTANCE`.

2. Install and start the API:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

   The API listens on `http://localhost:5155`. Swagger is available at `http://localhost:5155/swagger` in development. The API expects the LaundryGo SQL Server schema to have already been created; it does not apply EF migrations or create/seed the database at startup.

3. In a second terminal, start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

   Vite proxies `/api` requests to the Node API on port 5155. Open the URL printed by Vite (normally `http://localhost:5173`).

4. Optional password-reset delivery: configure SMTP variables (`EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USERNAME`, `EMAIL_SMTP_PASSWORD`, `EMAIL_FROM`) or Twilio variables in `backend/.env`. Set a unique random `PASSWORD_RESET_CODE_PEPPER`; delivery is not available until a provider is configured.

## Application areas

- Customer: registration/login, service selection, booking, order tracking, notifications, pickup token, and profile.
- Staff: dashboard, queue, order processing, pickup verification, customer lookup, and notifications.
- Owner: dashboard, order queue, payments, notifications, audit log, account management, service pricing, reports, and shop settings.

Server authorization restricts owner endpoints to owners, staff workflow endpoints to staff/owners, and customer order endpoints to customers. Frontend route guards are supplemental and do not replace API authorization.

## References

- [API and workflow reference](docs/API_AND_WORKFLOWS.md)
- [Database ERD and data dictionary](docs/DATABASE.md)
- [Requirements traceability and submission checklist](docs/REQUIREMENTS_TRACEABILITY.md)
- [Architecture and deployment notes](docs/ARCHITECTURE.md)
- [Project risks, ethics, and analysis](docs/PROJECT_ANALYSIS.md)

## Integration boundaries and security

The customer ordering, staff order-processing, notifications, authentication, owner account provisioning, pickup-token redemption, password reset, reports, Services & Prices editor, and Audit Log use the API. Some dashboards and shop settings still use local demonstration data. Service photos remain browser-cached because the API does not persist image files.

The Node API uses HttpOnly authentication cookies, role checks, parameterized SQL queries, bcrypt password hashing, expiring one-time pickup tokens, request-origin checks, security headers, rate limits, and audit records. Use HTTPS for deployment, keep server secrets out of Vite variables, apply least-privilege database access, and maintain tested database backups. Replace development contact details with synthetic data before screenshots or presentations.

## Team

- ALCALA, LADYJANE
- ASENJO, CHENNY MAE
- ESCOBIDO, JAMES AARON
- GEALON, PRINCESS EARL
