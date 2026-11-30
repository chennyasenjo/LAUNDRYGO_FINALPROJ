/*
  Optional cleanup for the synthetic verification records created during the
  Codex end-to-end checks on 2026-11-30. Run in SSMS as a database administrator.
  This targets only the uniquely prefixed example.test accounts and the
  recorded synthetic verification order/service.
*/
USE [LGo_db];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;

DECLARE @TestUsers TABLE (UserId bigint PRIMARY KEY);
INSERT INTO @TestUsers(UserId)
SELECT UserId
FROM dbo.Users
WHERE Email LIKE N'codex-auth-%@example.test'
   OR Email LIKE N'codex-role-%@example.test'
   OR Email LIKE N'codex-qr-%@example.test'
   OR Email LIKE N'codex-staff-final-%@example.test'
   OR Email LIKE N'codex-owner-suite-%@example.test'
   OR Email LIKE N'codex-managed-%@example.test'
   OR Email LIKE N'codex-staff-finish-%@example.test'
   OR Email LIKE N'codex-rolecheck-%@example.test'
   OR Email LIKE N'codex-rolecheck-staff-%@example.test'
   OR Email LIKE N'codex-finalrole-%@example.test'
   OR Email LIKE N'codex-finalrole-staff-%@example.test';

DECLARE @TestOrders TABLE (OrderId bigint PRIMARY KEY, OrderCode nvarchar(32));
INSERT INTO @TestOrders(OrderId, OrderCode)
SELECT OrderId, OrderCode
FROM dbo.Orders
WHERE OrderCode = N'LG-20261130-795C5639F3F4'
  AND Notes LIKE N'Synthetic auth+QR test %';

DELETE n
FROM dbo.Notifications n
WHERE n.OrderId IN (SELECT OrderId FROM @TestOrders)
   OR n.UserId IN (SELECT UserId FROM @TestUsers)
   OR n.TriggeredByUserId IN (SELECT UserId FROM @TestUsers);

DELETE t
FROM dbo.PickupTokens t
WHERE t.OrderId IN (SELECT OrderId FROM @TestOrders)
   OR t.IssuedByUserId IN (SELECT UserId FROM @TestUsers);

DELETE p
FROM dbo.Payments p
WHERE p.OrderId IN (SELECT OrderId FROM @TestOrders)
   OR p.ConfirmedByUserId IN (SELECT UserId FROM @TestUsers);

DELETE h
FROM dbo.OrderStatusHistory h
WHERE h.OrderId IN (SELECT OrderId FROM @TestOrders)
   OR h.ChangedByUserId IN (SELECT UserId FROM @TestUsers);

DELETE a
FROM dbo.OrderAddOns a
WHERE a.OrderId IN (SELECT OrderId FROM @TestOrders);

DELETE l
FROM dbo.AuditLogs l
WHERE l.ActorUserId IN (SELECT UserId FROM @TestUsers)
   OR (l.EntityType = N'Order' AND l.EntityId IN (SELECT OrderCode FROM @TestOrders))
   OR (l.EntityType = N'User' AND l.EntityId IN (SELECT CONVERT(nvarchar(100), UserId) FROM @TestUsers));

DELETE r
FROM dbo.PasswordResetTokens r
WHERE r.UserId IN (SELECT UserId FROM @TestUsers);

DELETE o
FROM dbo.Orders o
WHERE o.OrderId IN (SELECT OrderId FROM @TestOrders)
   OR o.CustomerUserId IN (SELECT UserId FROM @TestUsers)
   OR o.CreatedByUserId IN (SELECT UserId FROM @TestUsers);

DELETE s
FROM dbo.Services s
WHERE s.Name LIKE N'Codex QA %'
  AND NOT EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.ServiceId = s.ServiceId);

DELETE u
FROM dbo.Users u
JOIN @TestUsers t ON t.UserId = u.UserId
WHERE NOT EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.CustomerUserId = u.UserId OR o.CreatedByUserId = u.UserId)
  AND NOT EXISTS (SELECT 1 FROM dbo.OrderStatusHistory h WHERE h.ChangedByUserId = u.UserId)
  AND NOT EXISTS (SELECT 1 FROM dbo.Payments p WHERE p.ConfirmedByUserId = u.UserId)
  AND NOT EXISTS (SELECT 1 FROM dbo.PickupTokens p WHERE p.IssuedByUserId = u.UserId)
  AND NOT EXISTS (SELECT 1 FROM dbo.Notifications n WHERE n.UserId = u.UserId OR n.TriggeredByUserId = u.UserId)
  AND NOT EXISTS (SELECT 1 FROM dbo.AuditLogs l WHERE l.ActorUserId = u.UserId)
  AND NOT EXISTS (SELECT 1 FROM dbo.PasswordResetTokens r WHERE r.UserId = u.UserId);

COMMIT TRANSACTION;

SELECT
  (SELECT COUNT(*) FROM @TestUsers) AS MatchedSyntheticAccounts,
  (SELECT COUNT(*) FROM @TestOrders) AS MatchedSyntheticOrders,
  (SELECT COUNT(*) FROM dbo.Users WHERE Email LIKE N'codex-%@example.test') AS RemainingCodexTestAccounts,
  (SELECT COUNT(*) FROM dbo.Orders WHERE OrderCode = N'LG-20261130-795C5639F3F4') AS RemainingVerificationOrders;
GO
