# Project analysis, risks, ethics, and trust

These are project-specific working drafts derived from the current code. The team should review them with the instructor and replace assumptions with interview, test, and deployment evidence.

## SWOT: current/manual process and proposed system

| Area | Manual/current counter process (validate with shop users) | Proposed LaundryGo system |
|---|---|---|
| Strengths | Familiar, direct staff/customer interaction; no device required | Centralized order state, visible order history, customer self-service, role-separated staff workflow, one-time pickup token |
| Weaknesses | Paper/word-of-mouth status updates can be inconsistent; reports require manual collation | Requires internet/device availability; several Owner/Admin functions and reset/profile flows remain partially integrated |
| Opportunities | Standardize order intake and status updates | Reduce status inquiries, support staff-assisted bookings, improve reporting after API integration |
| Threats | Lost records, peak-time queueing, unclear pickup authorization | Account compromise, service/database outage, accidental disclosure of contact data, token sharing, incomplete backup/recovery |

## Risk register

| Risk | Likelihood / impact (initial estimate) | Mitigation and owner action |
|---|---|---|
| Personal data breach | Medium / High | Minimize collected fields, restrict access by role, HTTPS, least-privilege SQL credentials, retention/deletion process, incident response, and synthetic demo data. |
| API or database outage | Medium / High | Monitor health, document recovery steps, back up SQL Server, and perform a restore drill before final presentation. |
| Wrong role reaches privileged operation | Low / High | Keep API policies authoritative; verify 401/403 for all roles and audit role changes. |
| Pickup token copied or replayed | Medium / High | Short expiry, hash lookup, single active token, atomic one-time redemption, safe customer display, and staff verification fallback. |
| Incorrect weight/payment/status entry | Medium / Medium | Validate server-side, retain status/payment history, record actor and reason, and provide correction process. |
| Local demo data mistaken for real records | High / Medium | Clearly label demo data, remove sample fallback behavior from production routes, and use synthetic accounts. |
| Secrets exposed in frontend or repository | Medium / High | Never use `VITE_` for server secrets, use user-secrets/secret manager, review commits and rotate any exposed values. |
| Staff cannot serve customers without smartphones | Medium / Medium | Keep staff-assisted counter booking and manual customer lookup/receipt process; document fallback when network/QR is unavailable. |
| Notification delivery is delayed | Medium / Low | Keep order status authoritative in the API; notifications are an alert channel, not proof of completion. |
| AI assistant gives harmful, inaccurate, or privacy-sensitive output | Medium / Medium | Clearly label it as AI, send only minimum service-catalog context and authenticated-customer booking status when requested, prohibit final decisions and secret collection, keep staff escalation available, and return a graceful fallback on provider failure. |

The project also includes the WashMate Gemini-based customer assistant. It is active only when the API key and model are configured. It uses current active service catalog facts and, for booking-status questions, injects only the authenticated customer's latest booking statuses or a matching booking by order code; it does not send profile or payment details. It must not make final decisions or replace staff support. The AI risks below remain relevant: provider outage, incorrect or fabricated output, prompt injection, overcollection of personal data, unavailable external service, and misleading users about AI identity.

## Ethical questions

1. **Consent:** Do customers understand why their contact number/address is collected and how order updates use it?
2. **Minimization:** Is every collected field necessary for booking, processing, or pickup?
3. **Access:** Can staff view only the customer/order information necessary to complete shop operations?
4. **Accuracy:** Can customers and staff correct inaccurate details without losing the audit trail?
5. **Fairness and accessibility:** Can customers without smartphones, reliable internet, or high digital confidence still book and collect laundry through staff assistance?
6. **Accountability:** Can a disputed status/payment/pickup be traced to a time and authorized account, with a clear correction path?

## Trust and privacy plan (team action)

- Publish a plain-language privacy notice and collect only needed account/order fields.
- State purpose, retention period, access roles, contact for privacy requests, and deletion/correction process consistent with the Philippine Data Privacy Act and school guidance.
- Restrict customer data to the account owner and authorized shop roles; do not expose staff customer-directory APIs broadly.
- Use HTTPS, server-side role checks, secure cookies, password hashing, secret storage, SQL least privilege, and tested backups.
- Use generated/synthetic data for screenshots, demos, and shared test accounts; avoid real personal data in repositories or presentation media.
- Record who can export reports and persist export audit events on the server. Current report export events are only recorded through the frontend audit helper.

## Digitization versus digital transformation

| Feature | Digitization | Digital transformation |
|---|---|---|
| Booking | Replacing a paper intake form with an online form | Combining customer self-service with staff-assisted intake, validating service capacity, and using a shared order record for the whole shop |
| Status updates | Showing a digital status label | Using a consistent lifecycle and notifications to coordinate staff and customer expectations and identify bottlenecks |
| Pickup | Giving the customer a digital pickup code | Verifying a single-use token against the order, recording the releasing staff member, and retaining a manual fallback for access or network problems |

## Emerging technology position

The selected emerging-technology direction is QR-based pickup verification. The customer UI renders the one-time token as a QR code and also provides a copyable token for manual fallback. Staff can scan the QR using the camera scanner or enter the token manually, then explicitly confirm redemption. The user reports that camera scanning and successful redemption work in their browser, and that trying the same code again is rejected. Local API checks using temporary synthetic data also passed: not-ready and unpaid orders were rejected with 409, an expired token was rejected with 410, authenticated Customer and anonymous calls to Staff redemption were rejected with 403 and 401, and Staff was blocked from issuing a customer QR with 403. The temporary QA records were removed. The backend stores a hash for lookup, protects the value needed to re-display an active code, and records order release, status history, audit event, and customer notification upon successful redemption. The instructor should confirm that pickup verification is accepted as the QR-based emerging-technology feature for the approved LaundryGo scenario, since the brief's example names verification of released documents.
