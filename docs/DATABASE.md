# LaundryGo database: ERD and data dictionary

This document describes the existing SQL Server schema consumed by the active Node.js API in `backend/src`. Verify the schema against the target SQL Server instance before final submission.

```mermaid
erDiagram
    Roles ||--o{ Users : assigns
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

    Roles {
        int RoleId PK
        string Code UK
        string Name
    }
    Users {
        long UserId PK
        int RoleId FK
        string Email UK
        string Phone UK
        string PasswordHash
        string FullName
        string Address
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
        datetime CreatedAt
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
        datetime ConfirmedAt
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
```

## Tables

| Table | Purpose and notable constraints |
|---|---|
| `Roles` | Seeded role catalog: customer, staff, owner. `Code` is unique. |
| `Users` | Customer and shop accounts. Email and phone have filtered unique indexes; at least one must be present. Passwords are stored as hashes. |
| `Services` | Service catalog with non-negative per-kilogram price and positive turnaround time. |
| `AddOns` | Optional catalog items priced per load. |
| `OrderStatuses` | Seeded lifecycle statuses. Code and display order are unique/orderable. |
| `Orders` | One service per order; stores identity and price snapshots. Source is constrained to `online` or `walk_in`. Customer account is nullable for a counter walk-in; creator is required. Row version supports concurrency. |
| `OrderAddOns` | Many-to-many order add-on selection with name and price snapshots. Composite primary key prevents duplicate selection. |
| `OrderStatusHistory` | Append-only lifecycle changes with actor, reason, and timestamp. |
| `Payments` | Payment attempts and confirmations. Method/status/amount are constrained; filtered unique index permits at most one confirmed payment per order. |
| `Notifications` | Per-user in-app notifications, optionally linked to an order and triggering user. |
| `AuditLogs` | Actor/action/entity and before/after JSON for operational traceability. |
| `PickupTokens` | Hashed token lookup plus protected token material, expiry/use/revocation timestamps. Unique filtered index allows one active token per order. |
| `PasswordResetTokens` | At most one reset code per user. Stores a random salt and HMAC hash, delivery channel, expiry, last-send time, capped attempts, and row version; cascades when the account is deleted. |

The schema contains more than the six related tables required by the brief and uses explicit PK/FK relationships, unique indexes, check constraints, and price/name snapshots. The team still needs to provide a reviewed normalization/3NF explanation and a tested backup-and-restore record.
