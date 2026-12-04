# LaundryGo database: ERD and data dictionary

This document reflects the active EF Core model in `backend/LaundryGo.Api/Data/LaundryGoDbContext.cs`. Verify it against the target SQL Server after migrations before final submission.

```mermaid
erDiagram
    Users ||--o{ Orders : places
    Users ||--o{ Orders : records
    Services ||--o{ Orders : selected_for
    OrderStatuses ||--o{ Orders : current_status
    Orders ||--o{ OrderAddOns : includes
    AddOns ||--o{ OrderAddOns : catalog_item
    Orders ||--o{ OrderStatusHistory : history
    OrderStatuses ||--o{ OrderStatusHistory : from_status
    OrderStatuses ||--o{ OrderStatusHistory : to_status
    Users ||--o{ OrderStatusHistory : changes
    Orders ||--o{ Payments : payment_attempts
    Users ||--o{ Payments : confirms
    Users ||--o{ Notifications : receives
    Orders ||--o{ Notifications : relates_to
    Users ||--o{ Notifications : triggers
    Users ||--o{ AuditLogs : acts
    Orders ||--o{ PickupTokens : pickup_token
    Users ||--o{ PickupTokens : issues
    Users ||--o| PasswordResetTokens : reset_code

    Users {
        long UserId PK
        int RoleId "1 customer, 2 staff, 3 owner"
        string Email UK
        string Phone UK
        string PasswordHash
        string FullName
        string Address
        guid SecurityStamp
        bool IsActive
        datetime CreatedAt
        datetime UpdatedAt
    }
    Services {
        int ServiceId PK
        string Code UK
        string Name
        decimal PricePerKg
        int TurnaroundHours
        bool IsActive
    }
    AddOns {
        int AddOnId PK
        string Code UK
        string Name
        string Description "Optional, max 500 characters"
        decimal PricePerLoad
        bool IsActive
    }
    OrderStatuses {
        int OrderStatusId PK
        string Code UK
        string Name
        int SortOrder
        bool IsTerminal
    }
    Orders {
        long OrderId PK
        string OrderCode UK
        long CustomerUserId FK
        long CreatedByUserId FK
        int OrderStatusId FK
        int ServiceId FK
        string Source
        decimal EstimatedWeightKg
        decimal ActualWeightKg
        decimal PricePerKgSnapshot
        string CustomerNameSnapshot
        string CustomerPhoneSnapshot
        string ServiceNameSnapshot
        int BagsCount
        string PreferredPaymentMethod
        datetime RequestedAt
        datetime EstimatedReadyAt
        datetime ReleasedAt
        string Notes
        datetime CreatedAt
        datetime UpdatedAt
        binary RowVersion
    }
    OrderAddOns {
        long OrderId PK
        int AddOnId PK
        string NameSnapshot
        decimal PriceSnapshot
    }
    OrderStatusHistory {
        long OrderStatusHistoryId PK
        long OrderId FK
        int FromStatusId FK
        int ToStatusId FK
        long ChangedByUserId FK
        string Reason
        datetime ChangedAt
    }
    Payments {
        long PaymentId PK
        long OrderId FK
        long ConfirmedByUserId FK
        decimal Amount
        string Method
        string Status
        string Reference
        string SenderPhone
        string SubmissionNote
        datetime ConfirmedAt
        datetime CreatedAt
    }
    Notifications {
        long NotificationId PK
        long UserId FK
        long OrderId FK
        long TriggeredByUserId FK
        string Title
        string Message
        datetime ReadAt
        datetime CreatedAt
    }
    AuditLogs {
        long AuditLogId PK
        long ActorUserId FK
        string ActionCode
        string EntityType
        string EntityId
        string BeforeJson
        string AfterJson
        datetime CreatedAt
    }
    PickupTokens {
        long PickupTokenId PK
        long OrderId FK
        long IssuedByUserId FK
        string TokenHash UK
        string ProtectedToken
        datetime ExpiresAt
        datetime UsedAt
        datetime RevokedAt
    }
    PasswordResetTokens {
        long UserId PK, FK
        string Channel
        binary CodeSalt
        string CodeHash
        datetime ExpiresAt
        datetime LastSentAt
        int Attempts
        binary RowVersion
    }
    ShopSettings {
        short ShopSettingsId PK
        string SettingsJson
    }
```

## Tables

| Table | Purpose and notable constraints |
|---|---|
| `Users` | Customer and shop accounts. `RoleId` stores 1 (customer), 2 (staff), or 3 (owner), constrained by `CK_Users_RoleId`. Email and phone have filtered unique indexes; at least one must be present. New and successfully upgraded passwords use BCrypt hashes. |
| `Services` | Service catalog with non-negative per-kilogram price and positive turnaround time. |
| `AddOns` | Optional catalog items with description and active state, priced per load. |
| `OrderStatuses` | Seeded lifecycle statuses. Code and display order are unique/orderable. |
| `Orders` | One service per order; stores identity and price snapshots. Source is constrained to `online` or `walk_in`. Customer account is nullable for a counter walk-in; creator is required. Row version supports concurrency. A filtered `RequestedAt` index supports daily booking-capacity checks. |
| `OrderAddOns` | Many-to-many order add-on selection with name and price snapshots. Composite primary key prevents duplicate selection. |
| `OrderStatusHistory` | Append-only lifecycle changes with actor, reason, and timestamp. |
| `Payments` | Payment attempts and confirmations. Method/status/amount are constrained; filtered unique indexes permit at most one confirmed payment per order and prevent confirmed GCash references from being reused across orders. |
| `Notifications` | Per-user in-app notifications, optionally linked to an order and triggering user. |
| `AuditLogs` | Actor/action/entity and before/after JSON for operational traceability. |
| `PickupTokens` | Hashed token lookup plus protected token material, expiry/use/revocation timestamps. Unique filtered index allows one active token per order. |
| `PasswordResetTokens` | At most one reset code per user. Stores a random salt and HMAC hash, delivery channel, expiry, last-send time, capped attempts, and row version; cascades when the account is deleted. |
| `ShopSettings` | Shop and staff-permission configuration stored as a JSON document. It is a standalone configuration row with no relationship to other entities. |

## Normalization rationale

The schema stores the three fixed account roles as constrained numeric IDs on `Users`; this avoids maintaining a separate lookup table for a closed, fixed role set. Account data, service and add-on catalog data, lifecycle labels, payment, history, notification, pickup-token, and audit events remain in their own tables. `OrderAddOns` resolves the many-to-many relationship between orders and add-ons with a composite key.

`Orders` intentionally stores customer-name/phone and service-name/price snapshots. These are the values agreed at booking time and must remain stable if a customer edits their profile or an owner changes a catalog price later. They are historical transaction facts, not copies used to represent the current customer or service. Explain this snapshot exception in the project defense.

The active EF Core model contains **13 tables**. Twelve are related through primary and foreign keys; `ShopSettings` is a standalone configuration document. The SQL deployment script seeds service, add-on, and status catalogs. `backend/LaundryGo.Api/Migrations/SampleLaundryGoData.sql` adds disabled synthetic customers and linked demo orders for a disposable local/demo database. **Do not run the sample-data script against production.**

`backend/LaundryGo.Api/Migrations/DeployLaundryGoSchema.sql` is the SQL Server deployment script. Apply it to a disposable database first, then verify the resulting schema against this ERD. The least-privilege grant script and backup/restore drill instructions are also in the repository; the backup/restore drill still needs to be executed and recorded on the target SQL Server.
