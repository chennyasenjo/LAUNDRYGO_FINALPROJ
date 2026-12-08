/*
   Idempotent deployment for ReplaceRolesTableWithUserRoleId.
   Run in the LaundryGo database with a database owner/administrator account.
   Existing account role IDs are retained; unknown IDs stop the migration.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
    THROW 51000, 'dbo.Users is missing. Apply the LaundryGo schema first.', 1;

IF OBJECT_ID(N'dbo.__EFMigrationsHistory', N'U') IS NULL
    THROW 51001, 'EF migration history is missing. Apply the LaundryGo schema first.', 1;

IF NOT EXISTS (SELECT 1 FROM dbo.__EFMigrationsHistory WHERE MigrationId = N'20261202055654_ReplaceRolesTableWithUserRoleId')
BEGIN
    IF EXISTS (SELECT 1 FROM dbo.Users WHERE RoleId NOT IN (1, 2, 3))
        THROW 51002, 'Users contains an unknown RoleId. Review and correct those accounts before migration.', 1;

    BEGIN TRANSACTION;

    IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_Users_Roles_RoleId' AND parent_object_id = OBJECT_ID(N'dbo.Users'))
        ALTER TABLE dbo.Users DROP CONSTRAINT FK_Users_Roles_RoleId;

    IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Users_RoleId' AND object_id = OBJECT_ID(N'dbo.Users'))
        DROP INDEX IX_Users_RoleId ON dbo.Users;

    IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_Users_RoleId' AND parent_object_id = OBJECT_ID(N'dbo.Users'))
        ALTER TABLE dbo.Users WITH CHECK ADD CONSTRAINT CK_Users_RoleId CHECK (RoleId IN (1, 2, 3));

    IF OBJECT_ID(N'dbo.Roles', N'U') IS NOT NULL
        DROP TABLE dbo.Roles;

    INSERT dbo.__EFMigrationsHistory (MigrationId, ProductVersion)
    VALUES (N'20261202055654_ReplaceRolesTableWithUserRoleId', N'8.0.34');

    COMMIT TRANSACTION;
END;
GO

/* Verify: RoleId 1=customer, 2=staff, 3=owner; RolesTableObjectId should be NULL. */
SELECT RoleId, COUNT_BIG(*) AS Accounts
FROM dbo.Users
GROUP BY RoleId
ORDER BY RoleId;
SELECT OBJECT_ID(N'dbo.Roles', N'U') AS RolesTableObjectId;
GO
