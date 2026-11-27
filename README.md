# LAUNDRYGO_FINALPROJ



Members:

ALCALA, LADYJANE
ASENJO, CHENNY MAE
ESCOBIDO, JAMES AARON
GEALON, PRINCESS EARL

## Customer account recovery

Customer registration and login use the ASP.NET API, HttpOnly authentication cookies, and its local SQLite database. Forgot Password lets the customer select email or SMS. Email delivery uses an SMTP relay (including providers such as SendGrid's SMTP relay); SMS delivery uses Twilio. Reset codes expire after 10 minutes, can be tried at most 5 times, and are limited to one send per account every 60 seconds.

Start the API from `backend/LaundryGo.API` with `dotnet run --launch-profile http`, and start the frontend from `frontend` with `npm run dev`. The Vite development server proxies `/api` requests to `http://localhost:5148`.

Configure secrets outside source control, for example with .NET user-secrets from the API project directory:

```powershell
dotnet user-secrets init
dotnet user-secrets set "PasswordReset:CodePepper" "<stable random secret of at least 32 characters>"
dotnet user-secrets set "Email:SmtpHost" "<SMTP host>"
dotnet user-secrets set "Email:SmtpPort" "587"
dotnet user-secrets set "Email:EnableSsl" "true"
dotnet user-secrets set "Email:FromAddress" "<verified sender address>"
dotnet user-secrets set "Email:SmtpUsername" "<SMTP username>"
dotnet user-secrets set "Email:SmtpPassword" "<SMTP password>"
dotnet user-secrets set "Twilio:AccountSid" "<Twilio account SID>"
dotnet user-secrets set "Twilio:AuthToken" "<Twilio auth token>"
dotnet user-secrets set "Twilio:FromNumber" "<Twilio E.164 number>"
```

Only configure the delivery method(s) that the shop will offer. The reset screen reports a configuration error instead of claiming a code was sent when the selected provider is unavailable. For deployment, configure `Frontend:Origins` for the deployed frontend origin, route `/api` to the backend, and use HTTPS. Existing accounts stored only in browser local storage are not migrated automatically; customers must register with the API-backed account system.
