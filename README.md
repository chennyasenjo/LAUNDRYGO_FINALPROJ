# LaundryGo

LaundryGo is a QR-assisted laundry booking and shop workflow application. The repository contains a React/Vite frontend and an ASP.NET Core 8 Web API using Entity Framework Core and SQL Server.

## Run locally

Prerequisites: .NET 8 SDK, Node.js/npm, and SQL Server (or LocalDB for a separate development database).

`backend/.env.example` is a placeholder-only configuration reference. ASP.NET Core does not load `.env` files automatically; use .NET user-secrets locally and configure environment variables in the deployment host.

1. Configure the API connection string using .NET user secrets from `backend/LaundryGo.Api`:

   ```powershell
   dotnet user-secrets init
   dotnet user-secrets set "ConnectionStrings:LaundryGo" "Server=<server>;Database=<database>;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True"
   ```

   The checked-in development settings target the local `SQLEXPRESS` instance (`localhost\\SQLEXPRESS`). Override that value on each machine as needed; do not commit credentials or production connection strings.

   The Vite development server proxies `/api` to the local API, so local browser requests are same-origin. For a cross-origin deployment, set `Frontend:Origins` to the exact frontend origins (for example with `Frontend__Origins__0`) and set the frontend's `VITE_API_BASE_URL` to the API URL. Credentialed CORS is enabled only for the configured origins; do not use `*`.

   GCash receipt download links use `Backend:BaseUrl` when configured. If the API and frontend share an origin or the frontend proxies `/api`, the frontend base URL/origin is used; set `Backend:BaseUrl` (for example `Backend__BaseUrl`) to the public API origin when they are hosted separately.

2. The API automatically applies pending EF Core migrations when started in Development. To apply or verify migrations manually:

   ```powershell
   dotnet tool install --global dotnet-ef --version "8.0.*"
   cd backend/LaundryGo.Api
   dotnet ef database update
   ```

   Apply migrations as an explicit deployment step outside Development. The integrated frontend development command starts the API, waits for `/api/health`, and then launches Vite. Swagger is enabled in Development.

   The idempotent SQL Server migration script is `backend/LaundryGo.Api/Migrations/DeployLaundryGoSchema.sql`. Create or select the target database in SSMS, then execute the script against it; it applies the schema and migration-defined catalog/status rows but does not create a database, customer accounts, or orders. Regenerate it after migration changes with:

   ```powershell
   dotnet ef migrations script --idempotent --project backend/LaundryGo.Api/LaundryGo.Api.csproj --output backend/LaundryGo.Api/Migrations/DeployLaundryGoSchema.sql
   ```

3. To enable password-reset delivery, configure secrets locally (do not commit them). Email example:

   ```powershell
   cd backend/LaundryGo.Api
   dotnet user-secrets set "PasswordReset:CodePepper" "<random secret with at least 32 bytes>"
   dotnet user-secrets set "EmailSettings:SmtpServer" "smtp.gmail.com"
   dotnet user-secrets set "EmailSettings:Port" "587"
   dotnet user-secrets set "EmailSettings:SenderEmail" "<your verified Gmail address>"
   dotnet user-secrets set "EmailSettings:AppPassword" "<your 16-character Google App Password>"
   ```

   After configuring SMTP and the code pepper, start the API and request a reset for a registered Gmail account you control. Verify the emailed code first, then set the new password in the modal. The route enforces Gmail validation, expiry, resend cooldown, attempt limits, and API rate limiting; it returns 503 when delivery is not configured. Confirm real delivery and completion before a production/demo claim.

4. To enable the customer assistant, create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey), then configure it and a model available to your project as .NET user secrets:

   ```powershell
   cd backend/LaundryGo.Api
   dotnet user-secrets set "Assistant:ApiKey" "<your Gemini API key>"
   dotnet user-secrets set "Assistant:Model" "gemini-3.5-flash-lite"
   dotnet user-secrets set "Assistant:FallbackModel" "gemini-3.1-flash-lite"
   ```

   Keep the key out of source control and frontend environment variables. The customer-only endpoint sends recent chat messages and active service catalog details to Gemini. For booking-status questions, it also sends a minimal snapshot of the authenticated customer's latest five bookings, or the matching booking when an order code is provided (status, service, and relevant dates only; no profile or payment details). The assistant stays unavailable until the API key and primary model are configured. When Gemini returns HTTP 429 or 503, it retries with the configured fallback model; the frontend uses local help when the AI service is unavailable. The assistant must not make final booking or payment decisions. Gemini free-tier quotas and model availability can change; check [Google's current pricing and limits](https://ai.google.dev/gemini-api/docs/pricing).

5. Optional GCash confirmation SMS and email alerts use Semaphore and Resend provider hooks. Configure secrets locally; without them, payment confirmation still succeeds and the API logs that delivery was skipped:

   ```powershell
   cd backend/LaundryGo.Api
   dotnet user-secrets set "LaundryGo:Alerts:SemaphoreApiKey" "<Semaphore API key>"
   dotnet user-secrets set "LaundryGo:Alerts:SemaphoreSenderName" "<approved sender name>"
   dotnet user-secrets set "LaundryGo:Alerts:ResendApiKey" "<Resend API key>"
   dotnet user-secrets set "LaundryGo:Alerts:EmailFrom" "<verified sender address>"
   ```

6. Start the frontend and API together (or start the frontend in a second terminal if the API is already running):

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

   `npm run dev` reuses a healthy API on port 5148 or starts it automatically, then starts Vite on port 5173. Open the URL printed by Vite. To run only Vite when managing the API separately, use `npm run dev:web`.

## Active application areas

- Customer: registration/login, service selection, booking, order tracking, notifications, pickup token, profile, and AI assistant.
- Staff: dashboard, queue, order processing, pickup verification, customer lookup, and notifications.
- Owner: dashboard, order queue, payments, notifications, audit log, account management, service pricing, reports, and shop settings.

The role guard is enforced in both the frontend routes and API endpoints. Owner endpoints require the `owner` role; staff endpoints allow `staff` and `owner`; customer order endpoints require `customer`.

## API and schema references

- [API and workflow reference](docs/API_AND_WORKFLOWS.md)
- [Database ERD and data dictionary](docs/DATABASE.md)
- [Requirements traceability and submission checklist](docs/REQUIREMENTS_TRACEABILITY.md)
- [Architecture and deployment notes](docs/ARCHITECTURE.md)
- [Project risks, ethics, and analysis](docs/PROJECT_ANALYSIS.md)

## Current integration boundaries

The customer ordering, staff order-processing, notifications, account authentication, owner account provisioning, pickup-token redemption, password reset, reports, Services & Prices editor, and Audit Log view use the API. Service photos remain cached in the current browser because the service API does not store image files; service names, descriptions, prices, turnaround times, and active state are persisted in SQL Server. Owner dashboards and shop settings still use local demonstration data. Password reset uses email-only SMTP and requires credentials plus a code pepper configured through user-secrets or the deployment secret store. Public deployment URLs, instructor approval of the LaundryGo topic, and usability-study evidence must be supplied by the team; this repository does not claim those have been completed.

## Security notes

- Never commit `.env`, connection strings, bootstrap keys, mail/SMS credentials, or real customer exports.
- Keep the owner bootstrap key in API user secrets or deployment environment variables. Do not prefix server secrets with `VITE_`.
- Use synthetic accounts and customer data in demos. Replace any real contact information in development databases before screenshots or presentations.
- Use HTTPS in deployment. The API uses an HttpOnly authentication cookie and role-based endpoint authorization.

## Team

- ALCALA, LADYJANE
- ASENJO, CHENNY MAE
- ESCOBIDO, JAMES AARON
- GEALON, PRINCESS EARL
