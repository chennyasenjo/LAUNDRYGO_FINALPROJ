/*
   Run once in SQL Server Management Studio as a database administrator.
   Replace the password placeholder before execution and enable SQL Server
   authentication if this instance currently accepts Windows logins only.
   This login is for the Express API only; run schema/migration scripts separately.
*/
USE [master];
GO
DECLARE @LaundryGoApiPassword nvarchar(128) = N'<replace-with-a-unique-strong-password>';
IF SUSER_ID(N'laundrygo_api') IS NULL
BEGIN
    DECLARE @CreateLogin nvarchar(max) = N'CREATE LOGIN [laundrygo_api] WITH PASSWORD = '
      + QUOTENAME(@LaundryGoApiPassword, N'''')
      + N', CHECK_POLICY = ON, CHECK_EXPIRATION = OFF, DEFAULT_DATABASE = [LGo_db];';
    EXEC sys.sp_executesql @CreateLogin;
END
ELSE
BEGIN
    DECLARE @AlterLogin nvarchar(max) = N'ALTER LOGIN [laundrygo_api] WITH PASSWORD = '
      + QUOTENAME(@LaundryGoApiPassword, N'''')
      + N', CHECK_POLICY = ON, CHECK_EXPIRATION = OFF;';
    EXEC sys.sp_executesql @AlterLogin;
END;
ALTER LOGIN [laundrygo_api] ENABLE;
GO

USE [LGo_db];
GO
IF DATABASE_PRINCIPAL_ID(N'laundrygo_api') IS NULL
    CREATE USER [laundrygo_api] FOR LOGIN [laundrygo_api];
GO

GRANT SELECT ON OBJECT::dbo.Roles TO [laundrygo_api];
GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.Users TO [laundrygo_api];
GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.Services TO [laundrygo_api];
GRANT SELECT ON OBJECT::dbo.AddOns TO [laundrygo_api];
GRANT SELECT ON OBJECT::dbo.OrderStatuses TO [laundrygo_api];
GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.Orders TO [laundrygo_api];
GRANT SELECT, INSERT ON OBJECT::dbo.OrderAddOns TO [laundrygo_api];
GRANT SELECT, INSERT ON OBJECT::dbo.OrderStatusHistory TO [laundrygo_api];
GRANT SELECT, INSERT ON OBJECT::dbo.Payments TO [laundrygo_api];
GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.Notifications TO [laundrygo_api];
GRANT SELECT, INSERT ON OBJECT::dbo.AuditLogs TO [laundrygo_api];
GRANT SELECT, INSERT, UPDATE ON OBJECT::dbo.PickupTokens TO [laundrygo_api];
GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.PasswordResetTokens TO [laundrygo_api];
GO
