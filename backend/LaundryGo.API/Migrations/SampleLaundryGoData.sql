/*
   Synthetic, idempotent demo fixture for a disposable LOCAL/DEMO database.
   Disabled customer accounts use .test email addresses and cannot sign in.
   This fixture does not create a password or expose real customer data.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @ActorUserId bigint;
DECLARE @Now datetimeoffset(0) = SYSDATETIMEOFFSET();

SELECT TOP (1) @ActorUserId = u.UserId
FROM dbo.Users AS u
WHERE u.IsActive = 1 AND u.RoleId IN (2, 3)
ORDER BY CASE u.RoleId WHEN 3 THEN 0 ELSE 1 END, u.UserId;

IF @ActorUserId IS NULL
    THROW 51000, 'Run the schema and create an active staff/owner account before loading demo data.', 1;

IF EXISTS
(
    SELECT 1
    FROM (VALUES
        ('maria.demo01@example.test', 'TEST-CUSTOMER-001', 'Maria Santos'),
        ('cesar.demo02@example.test', 'TEST-CUSTOMER-002', 'Cesar Reyes'),
        ('ana.demo03@example.test', 'TEST-CUSTOMER-003', 'Ana Cruz'),
        ('rina.demo04@example.test', 'TEST-CUSTOMER-004', 'Rina Castillo'),
        ('dante.demo05@example.test', 'TEST-CUSTOMER-005', 'Dante Mercado'),
        ('sofia.demo06@example.test', 'TEST-CUSTOMER-006', 'Sofia Villanueva'),
        ('carlo.demo07@example.test', 'TEST-CUSTOMER-007', 'Carlo Bautista')
    ) AS sample(Email, Phone, FullName)
    JOIN dbo.Users AS existing ON existing.Email = sample.Email
    WHERE existing.Phone <> sample.Phone OR existing.FullName <> sample.FullName
       OR existing.PasswordHash <> 'DEMO-LOGIN-DISABLED' OR existing.IsActive <> 0
)
    THROW 51001, 'A reserved demo email already belongs to a non-fixture account. Review the collision before running this script.', 1;

BEGIN TRANSACTION;

INSERT dbo.Users (RoleId, Email, Phone, PasswordHash, FullName, Address, IsActive, CreatedAt, UpdatedAt)
SELECT 1, source.Email, source.Phone, 'DEMO-LOGIN-DISABLED', source.FullName,
       'Synthetic demo record', 0, @Now, @Now
FROM (VALUES
    ('maria.demo01@example.test', 'TEST-CUSTOMER-001', 'Maria Santos'),
    ('cesar.demo02@example.test', 'TEST-CUSTOMER-002', 'Cesar Reyes'),
    ('ana.demo03@example.test', 'TEST-CUSTOMER-003', 'Ana Cruz'),
    ('rina.demo04@example.test', 'TEST-CUSTOMER-004', 'Rina Castillo'),
    ('dante.demo05@example.test', 'TEST-CUSTOMER-005', 'Dante Mercado'),
    ('sofia.demo06@example.test', 'TEST-CUSTOMER-006', 'Sofia Villanueva'),
    ('carlo.demo07@example.test', 'TEST-CUSTOMER-007', 'Carlo Bautista')
) AS source(Email, Phone, FullName)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Users AS existing WHERE existing.Email = source.Email);

DECLARE @Samples TABLE
(
    OrderCode nvarchar(32) NOT NULL PRIMARY KEY,
    CustomerEmail nvarchar(254) NOT NULL,
    ServiceCode nvarchar(64) NOT NULL,
    TargetStatusCode nvarchar(32) NOT NULL,
    EstimatedWeightKg decimal(8,3) NOT NULL,
    ActualWeightKg decimal(8,3) NULL,
    CreatedAt datetimeoffset(0) NOT NULL
);

INSERT @Samples VALUES
('LG-DEMO-20261202-01', 'maria.demo01@example.test', 'wash-dry-fold', 'pending_approval', 2.500, NULL, DATEADD(hour, -1, @Now)),
('LG-DEMO-20261202-02', 'cesar.demo02@example.test', 'wash-dry-press', 'received', 3.000, NULL, DATEADD(hour, -3, @Now)),
('LG-DEMO-20261202-03', 'ana.demo03@example.test', 'heavy-laundry', 'weighed', 3.000, 3.200, DATEADD(hour, -5, @Now)),
('LG-DEMO-20261202-04', 'rina.demo04@example.test', 'wash-dry-fold', 'paid', 4.000, 4.100, DATEADD(hour, -8, @Now)),
('LG-DEMO-20261202-05', 'dante.demo05@example.test', 'comforter-curtains', 'washing', 5.000, 5.200, DATEADD(hour, -12, @Now)),
('LG-DEMO-20261202-06', 'sofia.demo06@example.test', 'wash-dry-press', 'ready_for_pickup', 2.000, 2.300, DATEADD(day, -1, @Now)),
('LG-DEMO-20261202-07', 'carlo.demo07@example.test', 'heavy-laundry', 'released', 6.000, 5.800, DATEADD(day, -2, @Now));

INSERT dbo.Orders
(
    OrderCode, CustomerUserId, CreatedByUserId, OrderStatusId, ServiceId,
    CustomerNameSnapshot, CustomerPhoneSnapshot, ServiceNameSnapshot,
    PricePerKgSnapshot, EstimatedWeightKg, ActualWeightKg, BagsCount,
    PreferredPaymentMethod, Source, RequestedAt, EstimatedReadyAt, ReleasedAt,
    Notes, CreatedAt, UpdatedAt
)
SELECT s.OrderCode, customer.UserId, @ActorUserId, targetStatus.OrderStatusId, service.ServiceId,
       customer.FullName, customer.Phone, service.Name, service.PricePerKg,
       s.EstimatedWeightKg, s.ActualWeightKg, 1, 'Cash', 'online',
       s.CreatedAt, DATEADD(hour, service.TurnaroundHours, s.CreatedAt),
       CASE WHEN targetStatus.Code = 'released' THEN DATEADD(hour, 1, s.CreatedAt) END,
       'Synthetic demo order. Safe to remove with this fixture rollback script.', s.CreatedAt, @Now
FROM @Samples AS s
JOIN dbo.Users AS customer ON customer.Email = s.CustomerEmail
JOIN dbo.Services AS service ON service.Code = s.ServiceCode
JOIN dbo.OrderStatuses AS targetStatus ON targetStatus.Code = s.TargetStatusCode
WHERE NOT EXISTS (SELECT 1 FROM dbo.Orders AS existing WHERE existing.OrderCode = s.OrderCode);

;WITH DemoOrderStages AS
(
    SELECT o.OrderId, o.OrderCode, o.CreatedByUserId, o.CreatedAt, targetStatus.SortOrder AS TargetSort,
           stage.OrderStatusId AS ToStatusId, stage.SortOrder,
           LAG(stage.OrderStatusId) OVER (PARTITION BY o.OrderId ORDER BY stage.SortOrder) AS FromStatusId
    FROM dbo.Orders AS o
    JOIN @Samples AS sample ON sample.OrderCode = o.OrderCode
    JOIN dbo.OrderStatuses AS targetStatus ON targetStatus.Code = sample.TargetStatusCode
    JOIN dbo.OrderStatuses AS stage ON stage.SortOrder <= targetStatus.SortOrder AND stage.Code <> 'rejected'
)
INSERT dbo.OrderStatusHistory (OrderId, FromStatusId, ToStatusId, ChangedByUserId, Reason, ChangedAt)
SELECT OrderId, FromStatusId, ToStatusId, CreatedByUserId,
       CASE WHEN FromStatusId IS NULL THEN 'Synthetic demo booking submitted.' ELSE 'Synthetic demo workflow stage.' END,
       DATEADD(minute, SortOrder, CreatedAt)
FROM DemoOrderStages AS stages
WHERE NOT EXISTS
(
    SELECT 1 FROM dbo.OrderStatusHistory AS history
    WHERE history.OrderId = stages.OrderId
);

INSERT dbo.Payments (OrderId, ConfirmedByUserId, Amount, Method, Status, ConfirmedAt, CreatedAt)
SELECT o.OrderId, @ActorUserId,
       CONVERT(decimal(12,2), o.PricePerKgSnapshot * o.ActualWeightKg),
       'Cash', 'confirmed', DATEADD(minute, 20, o.CreatedAt), DATEADD(minute, 20, o.CreatedAt)
FROM dbo.Orders AS o
JOIN @Samples AS sample ON sample.OrderCode = o.OrderCode
JOIN dbo.OrderStatuses AS currentStatus ON currentStatus.OrderStatusId = o.OrderStatusId
WHERE currentStatus.SortOrder >= (SELECT SortOrder FROM dbo.OrderStatuses WHERE Code = 'paid')
  AND o.ActualWeightKg IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.Payments AS p WHERE p.OrderId = o.OrderId AND p.Status = 'confirmed');

COMMIT TRANSACTION;

SELECT o.OrderCode, o.CustomerNameSnapshot, status.Name AS Status,
       o.EstimatedWeightKg, o.ActualWeightKg,
       CONVERT(decimal(12,2), o.PricePerKgSnapshot * COALESCE(o.ActualWeightKg, o.EstimatedWeightKg)) AS DemoTotal
FROM dbo.Orders AS o
JOIN @Samples AS sample ON sample.OrderCode = o.OrderCode
JOIN dbo.OrderStatuses AS status ON status.OrderStatusId = o.OrderStatusId
ORDER BY o.CreatedAt DESC;

/* To remove ONLY this fixture, inspect the exact demo order codes and emails first, then run:
BEGIN TRANSACTION;
DELETE FROM dbo.Payments WHERE OrderId IN (SELECT OrderId FROM dbo.Orders WHERE OrderCode LIKE 'LG-DEMO-20261202-%');
DELETE FROM dbo.OrderStatusHistory WHERE OrderId IN (SELECT OrderId FROM dbo.Orders WHERE OrderCode LIKE 'LG-DEMO-20261202-%');
DELETE FROM dbo.Orders WHERE OrderCode LIKE 'LG-DEMO-20261202-%';
DELETE FROM dbo.Users
WHERE Email IN
(
    'maria.demo01@example.test', 'cesar.demo02@example.test',
    'ana.demo03@example.test', 'rina.demo04@example.test',
    'dante.demo05@example.test', 'sofia.demo06@example.test',
    'carlo.demo07@example.test'
)
AND Phone LIKE 'TEST-CUSTOMER-00%'
AND FullName IN ('Maria Santos', 'Cesar Reyes', 'Ana Cruz', 'Rina Castillo', 'Dante Mercado', 'Sofia Villanueva', 'Carlo Bautista')
AND PasswordHash = 'DEMO-LOGIN-DISABLED'
AND IsActive = 0
AND NOT EXISTS (SELECT 1 FROM dbo.Orders WHERE dbo.Orders.CustomerUserId = dbo.Users.UserId);
COMMIT TRANSACTION;
*/
