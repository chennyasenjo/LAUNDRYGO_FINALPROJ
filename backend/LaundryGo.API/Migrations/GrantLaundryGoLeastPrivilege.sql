/*
   Run in the LaundryGo database as a database owner/administrator.
   This grants the permissions used by the active API to the existing
   laundrygo_api database user; it does not create a server login.
   Review existing role memberships/grants first. This cannot remove broader
   permissions inherited from db_owner, db_datareader, or db_datawriter.
*/
SET NOCOUNT ON;

IF DATABASE_PRINCIPAL_ID(N'laundrygo_api') IS NULL
    THROW 51000, 'Database user laundrygo_api does not exist in the selected database.', 1;

IF DATABASE_PRINCIPAL_ID(N'LaundryGoAppRole') IS NULL
    CREATE ROLE [LaundryGoAppRole] AUTHORIZATION [dbo];

IF NOT EXISTS
(
    SELECT 1
    FROM sys.database_role_members AS membership
    JOIN sys.database_principals AS rolePrincipal ON rolePrincipal.principal_id = membership.role_principal_id
    JOIN sys.database_principals AS memberPrincipal ON memberPrincipal.principal_id = membership.member_principal_id
    WHERE rolePrincipal.name = N'LaundryGoAppRole' AND memberPrincipal.name = N'laundrygo_api'
)
    ALTER ROLE [LaundryGoAppRole] ADD MEMBER [laundrygo_api];

GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.Users TO [LaundryGoAppRole];
GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.Services TO [LaundryGoAppRole];
GRANT SELECT ON OBJECT::dbo.AddOns TO [LaundryGoAppRole];
GRANT SELECT ON OBJECT::dbo.OrderStatuses TO [LaundryGoAppRole];
GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.Orders TO [LaundryGoAppRole];
GRANT SELECT, INSERT ON OBJECT::dbo.OrderAddOns TO [LaundryGoAppRole];
GRANT SELECT, INSERT ON OBJECT::dbo.OrderStatusHistory TO [LaundryGoAppRole];
GRANT SELECT, INSERT ON OBJECT::dbo.Payments TO [LaundryGoAppRole];
GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.Notifications TO [LaundryGoAppRole];
GRANT SELECT, INSERT ON OBJECT::dbo.AuditLogs TO [LaundryGoAppRole];
GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.PickupTokens TO [LaundryGoAppRole];
GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.PasswordResetTokens TO [LaundryGoAppRole];
GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.ShopSettings TO [LaundryGoAppRole];
GO

/* After granting, connect as laundrygo_api and verify the effective rights:
SELECT * FROM sys.fn_my_permissions(NULL, 'DATABASE') ORDER BY permission_name;
SELECT * FROM sys.fn_my_permissions('dbo.Users', 'OBJECT') ORDER BY permission_name;
SELECT * FROM sys.fn_my_permissions('dbo.Orders', 'OBJECT') ORDER BY permission_name;
*/
