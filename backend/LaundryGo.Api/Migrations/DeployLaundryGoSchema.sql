IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [OrderStatuses] (
        [OrderStatusId] int NOT NULL IDENTITY,
        [Code] nvarchar(32) NOT NULL,
        [Name] nvarchar(60) NOT NULL,
        [SortOrder] int NOT NULL,
        [IsTerminal] bit NOT NULL,
        CONSTRAINT [PK_OrderStatuses] PRIMARY KEY ([OrderStatusId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [Roles] (
        [RoleId] int NOT NULL IDENTITY,
        [Code] nvarchar(24) NOT NULL,
        [Name] nvarchar(60) NOT NULL,
        CONSTRAINT [PK_Roles] PRIMARY KEY ([RoleId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [Services] (
        [ServiceId] int NOT NULL IDENTITY,
        [Name] nvarchar(100) NOT NULL,
        [Description] nvarchar(1000) NULL,
        [PricePerKg] decimal(10,2) NOT NULL,
        [TurnaroundHours] int NOT NULL,
        [IsActive] bit NOT NULL,
        [CreatedAt] datetimeoffset(0) NOT NULL,
        [UpdatedAt] datetimeoffset(0) NOT NULL,
        CONSTRAINT [PK_Services] PRIMARY KEY ([ServiceId]),
        CONSTRAINT [CK_Services_PricePerKg] CHECK ([PricePerKg] >= 0),
        CONSTRAINT [CK_Services_TurnaroundHours] CHECK ([TurnaroundHours] > 0)
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [Users] (
        [UserId] bigint NOT NULL IDENTITY,
        [RoleId] int NOT NULL,
        [Email] nvarchar(254) NULL,
        [Phone] nvarchar(32) NULL,
        [PasswordHash] nvarchar(512) NOT NULL,
        [FullName] nvarchar(120) NOT NULL,
        [IsActive] bit NOT NULL,
        [CreatedAt] datetimeoffset(0) NOT NULL,
        [UpdatedAt] datetimeoffset(0) NOT NULL,
        CONSTRAINT [PK_Users] PRIMARY KEY ([UserId]),
        CONSTRAINT [CK_Users_EmailOrPhone] CHECK ([Email] IS NOT NULL OR [Phone] IS NOT NULL),
        CONSTRAINT [FK_Users_Roles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [Roles] ([RoleId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [AuditLogs] (
        [AuditLogId] bigint NOT NULL IDENTITY,
        [ActorUserId] bigint NULL,
        [ActionCode] nvarchar(80) NOT NULL,
        [EntityType] nvarchar(80) NOT NULL,
        [EntityId] nvarchar(100) NULL,
        [BeforeJson] nvarchar(max) NULL,
        [AfterJson] nvarchar(max) NULL,
        [CreatedAt] datetimeoffset(0) NOT NULL,
        CONSTRAINT [PK_AuditLogs] PRIMARY KEY ([AuditLogId]),
        CONSTRAINT [FK_AuditLogs_Users_ActorUserId] FOREIGN KEY ([ActorUserId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [Orders] (
        [OrderId] bigint NOT NULL IDENTITY,
        [OrderCode] nvarchar(32) NOT NULL,
        [CustomerUserId] bigint NULL,
        [CreatedByUserId] bigint NOT NULL,
        [OrderStatusId] int NOT NULL,
        [ServiceId] int NOT NULL,
        [CustomerNameSnapshot] nvarchar(120) NOT NULL,
        [CustomerPhoneSnapshot] nvarchar(32) NOT NULL,
        [ServiceNameSnapshot] nvarchar(100) NOT NULL,
        [PricePerKgSnapshot] decimal(10,2) NOT NULL,
        [EstimatedWeightKg] decimal(8,3) NOT NULL,
        [ActualWeightKg] decimal(8,3) NULL,
        [Source] nvarchar(16) NOT NULL,
        [RequestedAt] datetimeoffset(0) NULL,
        [EstimatedReadyAt] datetimeoffset(0) NULL,
        [Notes] nvarchar(2000) NULL,
        [CreatedAt] datetimeoffset(0) NOT NULL,
        [UpdatedAt] datetimeoffset(0) NOT NULL,
        CONSTRAINT [PK_Orders] PRIMARY KEY ([OrderId]),
        CONSTRAINT [CK_Orders_ActualWeight] CHECK ([ActualWeightKg] IS NULL OR [ActualWeightKg] >= 0),
        CONSTRAINT [CK_Orders_EstimatedWeight] CHECK ([EstimatedWeightKg] >= 0),
        CONSTRAINT [CK_Orders_PriceSnapshot] CHECK ([PricePerKgSnapshot] >= 0),
        CONSTRAINT [CK_Orders_Source] CHECK ([Source] IN ('online', 'walk_in')),
        CONSTRAINT [FK_Orders_OrderStatuses_OrderStatusId] FOREIGN KEY ([OrderStatusId]) REFERENCES [OrderStatuses] ([OrderStatusId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Orders_Services_ServiceId] FOREIGN KEY ([ServiceId]) REFERENCES [Services] ([ServiceId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Orders_Users_CreatedByUserId] FOREIGN KEY ([CreatedByUserId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Orders_Users_CustomerUserId] FOREIGN KEY ([CustomerUserId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [Notifications] (
        [NotificationId] bigint NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [OrderId] bigint NULL,
        [TriggeredByUserId] bigint NULL,
        [Title] nvarchar(160) NOT NULL,
        [Message] nvarchar(2000) NOT NULL,
        [ReadAt] datetimeoffset(0) NULL,
        [CreatedAt] datetimeoffset(0) NOT NULL,
        CONSTRAINT [PK_Notifications] PRIMARY KEY ([NotificationId]),
        CONSTRAINT [FK_Notifications_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([OrderId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Notifications_Users_TriggeredByUserId] FOREIGN KEY ([TriggeredByUserId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Notifications_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([UserId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [OrderStatusHistory] (
        [OrderStatusHistoryId] bigint NOT NULL IDENTITY,
        [OrderId] bigint NOT NULL,
        [FromStatusId] int NULL,
        [ToStatusId] int NOT NULL,
        [ChangedByUserId] bigint NULL,
        [Reason] nvarchar(1000) NULL,
        [ChangedAt] datetimeoffset(0) NOT NULL,
        CONSTRAINT [PK_OrderStatusHistory] PRIMARY KEY ([OrderStatusHistoryId]),
        CONSTRAINT [FK_OrderStatusHistory_OrderStatuses_FromStatusId] FOREIGN KEY ([FromStatusId]) REFERENCES [OrderStatuses] ([OrderStatusId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_OrderStatusHistory_OrderStatuses_ToStatusId] FOREIGN KEY ([ToStatusId]) REFERENCES [OrderStatuses] ([OrderStatusId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_OrderStatusHistory_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([OrderId]) ON DELETE CASCADE,
        CONSTRAINT [FK_OrderStatusHistory_Users_ChangedByUserId] FOREIGN KEY ([ChangedByUserId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [Payments] (
        [PaymentId] bigint NOT NULL IDENTITY,
        [OrderId] bigint NOT NULL,
        [ConfirmedByUserId] bigint NULL,
        [Amount] decimal(12,2) NOT NULL,
        [Method] nvarchar(16) NOT NULL,
        [Status] nvarchar(16) NOT NULL,
        [Reference] nvarchar(120) NULL,
        [ConfirmedAt] datetimeoffset(0) NULL,
        [CreatedAt] datetimeoffset(0) NOT NULL,
        CONSTRAINT [PK_Payments] PRIMARY KEY ([PaymentId]),
        CONSTRAINT [CK_Payments_Amount] CHECK ([Amount] >= 0),
        CONSTRAINT [CK_Payments_Method] CHECK ([Method] IN ('Cash', 'GCash', 'Maya')),
        CONSTRAINT [CK_Payments_Status] CHECK ([Status] IN ('pending', 'confirmed', 'voided', 'refunded')),
        CONSTRAINT [FK_Payments_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([OrderId]) ON DELETE CASCADE,
        CONSTRAINT [FK_Payments_Users_ConfirmedByUserId] FOREIGN KEY ([ConfirmedByUserId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE TABLE [PickupTokens] (
        [PickupTokenId] bigint NOT NULL IDENTITY,
        [OrderId] bigint NOT NULL,
        [IssuedByUserId] bigint NULL,
        [TokenHash] nvarchar(128) NOT NULL,
        [ExpiresAt] datetimeoffset(0) NOT NULL,
        [UsedAt] datetimeoffset(0) NULL,
        [RevokedAt] datetimeoffset(0) NULL,
        [CreatedAt] datetimeoffset(0) NOT NULL,
        [RowVersion] rowversion NOT NULL,
        CONSTRAINT [PK_PickupTokens] PRIMARY KEY ([PickupTokenId]),
        CONSTRAINT [FK_PickupTokens_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([OrderId]) ON DELETE CASCADE,
        CONSTRAINT [FK_PickupTokens_Users_IssuedByUserId] FOREIGN KEY ([IssuedByUserId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'OrderStatusId', N'Code', N'IsTerminal', N'Name', N'SortOrder') AND [object_id] = OBJECT_ID(N'[OrderStatuses]'))
        SET IDENTITY_INSERT [OrderStatuses] ON;
    EXEC(N'INSERT INTO [OrderStatuses] ([OrderStatusId], [Code], [IsTerminal], [Name], [SortOrder])
    VALUES (1, N''pending_approval'', CAST(0 AS bit), N''Pending Approval'', 1),
    (2, N''received'', CAST(0 AS bit), N''Received'', 2),
    (3, N''weighed'', CAST(0 AS bit), N''Weighed'', 3),
    (4, N''paid'', CAST(0 AS bit), N''Paid'', 4),
    (5, N''washing'', CAST(0 AS bit), N''Washing'', 5),
    (6, N''drying'', CAST(0 AS bit), N''Drying'', 6),
    (7, N''folding'', CAST(0 AS bit), N''Folding'', 7),
    (8, N''ready_for_pickup'', CAST(0 AS bit), N''Ready for Pickup'', 8),
    (9, N''released'', CAST(1 AS bit), N''Released'', 9),
    (10, N''rejected'', CAST(1 AS bit), N''Rejected'', 10)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'OrderStatusId', N'Code', N'IsTerminal', N'Name', N'SortOrder') AND [object_id] = OBJECT_ID(N'[OrderStatuses]'))
        SET IDENTITY_INSERT [OrderStatuses] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'RoleId', N'Code', N'Name') AND [object_id] = OBJECT_ID(N'[Roles]'))
        SET IDENTITY_INSERT [Roles] ON;
    EXEC(N'INSERT INTO [Roles] ([RoleId], [Code], [Name])
    VALUES (1, N''customer'', N''Customer''),
    (2, N''staff'', N''Staff''),
    (3, N''owner'', N''Owner'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'RoleId', N'Code', N'Name') AND [object_id] = OBJECT_ID(N'[Roles]'))
        SET IDENTITY_INSERT [Roles] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AuditLogs_ActorUserId_CreatedAt] ON [AuditLogs] ([ActorUserId], [CreatedAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AuditLogs_EntityType_EntityId_CreatedAt] ON [AuditLogs] ([EntityType], [EntityId], [CreatedAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Notifications_OrderId] ON [Notifications] ([OrderId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Notifications_TriggeredByUserId] ON [Notifications] ([TriggeredByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Notifications_UserId_ReadAt_CreatedAt] ON [Notifications] ([UserId], [ReadAt], [CreatedAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Orders_CreatedByUserId] ON [Orders] ([CreatedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Orders_CustomerUserId_CreatedAt] ON [Orders] ([CustomerUserId], [CreatedAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Orders_OrderCode] ON [Orders] ([OrderCode]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Orders_OrderStatusId_CreatedAt] ON [Orders] ([OrderStatusId], [CreatedAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Orders_ServiceId] ON [Orders] ([ServiceId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_OrderStatuses_Code] ON [OrderStatuses] ([Code]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrderStatusHistory_ChangedByUserId] ON [OrderStatusHistory] ([ChangedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrderStatusHistory_FromStatusId] ON [OrderStatusHistory] ([FromStatusId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrderStatusHistory_OrderId_ChangedAt] ON [OrderStatusHistory] ([OrderId], [ChangedAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrderStatusHistory_ToStatusId] ON [OrderStatusHistory] ([ToStatusId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Payments_ConfirmedByUserId] ON [Payments] ([ConfirmedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Payments_OrderId_CreatedAt] ON [Payments] ([OrderId], [CreatedAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_PickupTokens_IssuedByUserId] ON [PickupTokens] ([IssuedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_PickupTokens_OrderId_UsedAt_ExpiresAt] ON [PickupTokens] ([OrderId], [UsedAt], [ExpiresAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_PickupTokens_TokenHash] ON [PickupTokens] ([TokenHash]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Roles_Code] ON [Roles] ([Code]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_Users_Email] ON [Users] ([Email]) WHERE [Email] IS NOT NULL');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_Users_Phone] ON [Users] ([Phone]) WHERE [Phone] IS NOT NULL');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Users_RoleId] ON [Users] ([RoleId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128124227_InitialCreate'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261128124227_InitialCreate', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128125053_AddCustomerAddress'
)
BEGIN
    ALTER TABLE [Users] ADD [Address] nvarchar(500) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128125053_AddCustomerAddress'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261128125053_AddCustomerAddress', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    ALTER TABLE [Services] ADD [Code] nvarchar(64) NOT NULL DEFAULT N'';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    ALTER TABLE [Orders] ADD [BagsCount] int NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    ALTER TABLE [Orders] ADD [PreferredPaymentMethod] nvarchar(16) NOT NULL DEFAULT N'';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    CREATE TABLE [AddOns] (
        [AddOnId] int NOT NULL IDENTITY,
        [Code] nvarchar(64) NOT NULL,
        [Name] nvarchar(100) NOT NULL,
        [PricePerLoad] decimal(10,2) NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_AddOns] PRIMARY KEY ([AddOnId]),
        CONSTRAINT [CK_AddOns_PricePerLoad] CHECK ([PricePerLoad] >= 0)
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    CREATE TABLE [OrderAddOns] (
        [OrderId] bigint NOT NULL,
        [AddOnId] int NOT NULL,
        [NameSnapshot] nvarchar(100) NOT NULL,
        [PriceSnapshot] decimal(10,2) NOT NULL,
        CONSTRAINT [PK_OrderAddOns] PRIMARY KEY ([OrderId], [AddOnId]),
        CONSTRAINT [CK_OrderAddOns_PriceSnapshot] CHECK ([PriceSnapshot] >= 0),
        CONSTRAINT [FK_OrderAddOns_AddOns_AddOnId] FOREIGN KEY ([AddOnId]) REFERENCES [AddOns] ([AddOnId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_OrderAddOns_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([OrderId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'AddOnId', N'Code', N'IsActive', N'Name', N'PricePerLoad') AND [object_id] = OBJECT_ID(N'[AddOns]'))
        SET IDENTITY_INSERT [AddOns] ON;
    EXEC(N'INSERT INTO [AddOns] ([AddOnId], [Code], [IsActive], [Name], [PricePerLoad])
    VALUES (1, N''downy'', CAST(1 AS bit), N''Fabric conditioner / Downy'', 15.0),
    (2, N''rinse'', CAST(1 AS bit), N''Extra rinse'', 10.0),
    (3, N''stain'', CAST(1 AS bit), N''Stain treatment'', 20.0)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'AddOnId', N'Code', N'IsActive', N'Name', N'PricePerLoad') AND [object_id] = OBJECT_ID(N'[AddOns]'))
        SET IDENTITY_INSERT [AddOns] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'ServiceId', N'Code', N'CreatedAt', N'Description', N'IsActive', N'Name', N'PricePerKg', N'TurnaroundHours', N'UpdatedAt') AND [object_id] = OBJECT_ID(N'[Services]'))
        SET IDENTITY_INSERT [Services] ON;
    EXEC(N'INSERT INTO [Services] ([ServiceId], [Code], [CreatedAt], [Description], [IsActive], [Name], [PricePerKg], [TurnaroundHours], [UpdatedAt])
    VALUES (1, N''wash-dry-fold'', ''0001-01-01T00:00:00+00:00'', N''Everyday clothes washed, dried, and neatly folded.'', CAST(1 AS bit), N''Wash, Dry & Fold'', 30.0, 24, ''0001-01-01T00:00:00+00:00''),
    (2, N''wash-dry-press'', ''0001-01-01T00:00:00+00:00'', N''Clothes washed, dried, and pressed for a ready-to-wear finish.'', CAST(1 AS bit), N''Wash, Dry & Press'', 50.0, 48, ''0001-01-01T00:00:00+00:00''),
    (3, N''heavy-laundry'', ''0001-01-01T00:00:00+00:00'', N''For bedsheets, towels, tablecloths, and other heavier household laundry.'', CAST(1 AS bit), N''Heavy Laundry'', 40.0, 48, ''0001-01-01T00:00:00+00:00''),
    (4, N''comforter-curtains'', ''0001-01-01T00:00:00+00:00'', N''Special care for bulky bedding and curtains.'', CAST(1 AS bit), N''Comforters & Curtains'', 70.0, 72, ''0001-01-01T00:00:00+00:00'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'ServiceId', N'Code', N'CreatedAt', N'Description', N'IsActive', N'Name', N'PricePerKg', N'TurnaroundHours', N'UpdatedAt') AND [object_id] = OBJECT_ID(N'[Services]'))
        SET IDENTITY_INSERT [Services] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Services_Code] ON [Services] ([Code]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    EXEC(N'ALTER TABLE [Orders] ADD CONSTRAINT [CK_Orders_BagsCount] CHECK ([BagsCount] IS NULL OR [BagsCount] >= 0)');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    EXEC(N'ALTER TABLE [Orders] ADD CONSTRAINT [CK_Orders_PreferredPaymentMethod] CHECK ([PreferredPaymentMethod] IN (''Cash'', ''GCash'', ''Maya''))');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    CREATE UNIQUE INDEX [IX_AddOns_Code] ON [AddOns] ([Code]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    CREATE INDEX [IX_OrderAddOns_AddOnId] ON [OrderAddOns] ([AddOnId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128130037_AddBookingCatalog'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261128130037_AddBookingCatalog', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128131114_StaffOrderProcessing'
)
BEGIN
    ALTER TABLE [PickupTokens] ADD [ProtectedToken] nvarchar(512) NOT NULL DEFAULT N'';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128131114_StaffOrderProcessing'
)
BEGIN
    ALTER TABLE [Orders] ADD [ReleasedAt] datetimeoffset(0) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128131114_StaffOrderProcessing'
)
BEGIN
    ALTER TABLE [Orders] ADD [RowVersion] rowversion NOT NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128131114_StaffOrderProcessing'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_Payments_OrderId] ON [Payments] ([OrderId]) WHERE [Status] = ''confirmed''');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128131114_StaffOrderProcessing'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261128131114_StaffOrderProcessing', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128131430_ActivePickupQrPerOrder'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_PickupTokens_OrderId] ON [PickupTokens] ([OrderId]) WHERE [UsedAt] IS NULL AND [RevokedAt] IS NULL');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128131430_ActivePickupQrPerOrder'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261128131430_ActivePickupQrPerOrder', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128132241_AddAccountSecurityStamp'
)
BEGIN
    ALTER TABLE [Users] ADD [SecurityStamp] uniqueidentifier NOT NULL DEFAULT (NEWID());
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261128132241_AddAccountSecurityStamp'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261128132241_AddAccountSecurityStamp', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130090000_AddPasswordResetTokens'
)
BEGIN
    CREATE TABLE [PasswordResetTokens] (
        [UserId] bigint NOT NULL,
        [Channel] nvarchar(8) NOT NULL,
        [CodeSalt] varbinary(16) NOT NULL,
        [CodeHash] nvarchar(64) NOT NULL,
        [ExpiresAt] datetimeoffset(0) NOT NULL,
        [LastSentAt] datetimeoffset(0) NOT NULL,
        [Attempts] int NOT NULL,
        [RowVersion] rowversion NOT NULL,
        CONSTRAINT [PK_PasswordResetTokens] PRIMARY KEY ([UserId]),
        CONSTRAINT [CK_PasswordResetTokens_Attempts] CHECK ([Attempts] BETWEEN 0 AND 5),
        CONSTRAINT [CK_PasswordResetTokens_Channel] CHECK ([Channel] IN ('email', 'sms')),
        CONSTRAINT [FK_PasswordResetTokens_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([UserId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130090000_AddPasswordResetTokens'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130090000_AddPasswordResetTokens', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130101917_AddShopSettings'
)
BEGIN
    CREATE TABLE [ShopSettings] (
        [ShopSettingsId] smallint NOT NULL IDENTITY,
        [SettingsJson] nvarchar(max) NOT NULL,
        CONSTRAINT [PK_ShopSettings] PRIMARY KEY ([ShopSettingsId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130101917_AddShopSettings'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130101917_AddShopSettings', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201090251_AddGcashPaymentSubmission'
)
BEGIN
    ALTER TABLE [Payments] ADD [SenderPhone] nvarchar(32) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201090251_AddGcashPaymentSubmission'
)
BEGIN
    ALTER TABLE [Payments] ADD [SubmissionNote] nvarchar(500) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201090251_AddGcashPaymentSubmission'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201090251_AddGcashPaymentSubmission', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201234728_AddServicePhotos'
)
BEGIN
    ALTER TABLE [Services] ADD [PhotoContentType] nvarchar(32) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201234728_AddServicePhotos'
)
BEGIN
    ALTER TABLE [Services] ADD [PhotoData] varbinary(max) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201234728_AddServicePhotos'
)
BEGIN
    ALTER TABLE [Services] ADD [PhotoVersion] uniqueidentifier NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201234728_AddServicePhotos'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201234728_AddServicePhotos', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202055654_ReplaceRolesTableWithUserRoleId'
)
BEGIN
    ALTER TABLE [Users] DROP CONSTRAINT [FK_Users_Roles_RoleId];
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202055654_ReplaceRolesTableWithUserRoleId'
)
BEGIN
    DROP TABLE [Roles];
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202055654_ReplaceRolesTableWithUserRoleId'
)
BEGIN
    DROP INDEX [IX_Users_RoleId] ON [Users];
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202055654_ReplaceRolesTableWithUserRoleId'
)
BEGIN
    EXEC(N'ALTER TABLE [Users] ADD CONSTRAINT [CK_Users_RoleId] CHECK ([RoleId] IN (1, 2, 3))');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202055654_ReplaceRolesTableWithUserRoleId'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202055654_ReplaceRolesTableWithUserRoleId', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202132501_PersistEstimatedOrderTotal'
)
BEGIN
    ALTER TABLE [Orders] ADD [EstimatedTotal] decimal(12,2) NOT NULL DEFAULT 0.0;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202132501_PersistEstimatedOrderTotal'
)
BEGIN
    UPDATE [Orders]
    SET [EstimatedTotal] = ROUND(
        [PricePerKgSnapshot] * [EstimatedWeightKg]
        + COALESCE((
            SELECT SUM([PriceSnapshot])
            FROM [OrderAddOns]
            WHERE [OrderAddOns].[OrderId] = [Orders].[OrderId]
        ), 0),
        2
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202132501_PersistEstimatedOrderTotal'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202132501_PersistEstimatedOrderTotal', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203145837_AddAddOnDescription'
)
BEGIN
    ALTER TABLE [AddOns] ADD [Description] nvarchar(500) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203145837_AddAddOnDescription'
)
BEGIN
    EXEC(N'UPDATE [AddOns] SET [Description] = N''Softens fabrics and leaves a fresh, lasting scent.''
    WHERE [AddOnId] = 1;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203145837_AddAddOnDescription'
)
BEGIN
    EXEC(N'UPDATE [AddOns] SET [Description] = N''A thorough second rinse for sensitive skin or heavy loads.''
    WHERE [AddOnId] = 2;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203145837_AddAddOnDescription'
)
BEGIN
    EXEC(N'UPDATE [AddOns] SET [Description] = N''Targeted pre-wash treatment for tough stains.''
    WHERE [AddOnId] = 3;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203145837_AddAddOnDescription'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261203145837_AddAddOnDescription', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204041540_EnforceBookingAndGcashConstraints'
)
BEGIN
    IF EXISTS (
        SELECT UPPER([Reference])
        FROM [Payments]
        WHERE [Status] = N'confirmed'
          AND [Method] = N'GCash'
          AND [Reference] IS NOT NULL
        GROUP BY UPPER([Reference])
        HAVING COUNT_BIG(*) > 1
    )
    BEGIN
        ;THROW 51002, N'Confirmed GCash payments contain duplicate reference numbers. Resolve them before applying this migration.', 1;
    END;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204041540_EnforceBookingAndGcashConstraints'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_Payments_ConfirmedGcashReference] ON [Payments] ([Reference]) WHERE [Status] = ''confirmed'' AND [Method] = ''GCash'' AND [Reference] IS NOT NULL');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204041540_EnforceBookingAndGcashConstraints'
)
BEGIN
    EXEC(N'CREATE INDEX [IX_Orders_RequestedAt] ON [Orders] ([RequestedAt]) WHERE [RequestedAt] IS NOT NULL');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204041540_EnforceBookingAndGcashConstraints'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204041540_EnforceBookingAndGcashConstraints', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204152605_AddUserProfilePhoto'
)
BEGIN
    ALTER TABLE [Users] ADD [ProfilePhoto] varbinary(max) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204152605_AddUserProfilePhoto'
)
BEGIN
    ALTER TABLE [Users] ADD [ProfilePhotoContentType] nvarchar(32) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204152605_AddUserProfilePhoto'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204152605_AddUserProfilePhoto', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204190000_AddOrderPromotionSnapshots'
)
BEGIN
    ALTER TABLE [Orders] ADD [PromotionTitleSnapshot] nvarchar(120) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204190000_AddOrderPromotionSnapshots'
)
BEGIN
    ALTER TABLE [Orders] ADD [PromotionDiscountPercent] decimal(5,2) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204190000_AddOrderPromotionSnapshots'
)
BEGIN
    ALTER TABLE [Orders] ADD [PromotionDiscountAmount] decimal(12,2) NOT NULL DEFAULT 0.0;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204190000_AddOrderPromotionSnapshots'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204190000_AddOrderPromotionSnapshots', N'8.0.34');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    ALTER TABLE [Services] ADD [MinimumWeightKg] decimal(8,3) NOT NULL DEFAULT 0.5;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    ALTER TABLE [AddOns] ADD [Unit] nvarchar(16) NOT NULL DEFAULT N'load';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    EXEC(N'UPDATE [AddOns] SET [Unit] = N''load''
    WHERE [AddOnId] = 1;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    EXEC(N'UPDATE [AddOns] SET [Unit] = N''load''
    WHERE [AddOnId] = 2;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    EXEC(N'UPDATE [AddOns] SET [Unit] = N''load''
    WHERE [AddOnId] = 3;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    EXEC(N'UPDATE [Services] SET [MinimumWeightKg] = 0.5
    WHERE [ServiceId] = 1;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    EXEC(N'UPDATE [Services] SET [MinimumWeightKg] = 0.5
    WHERE [ServiceId] = 2;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    EXEC(N'UPDATE [Services] SET [MinimumWeightKg] = 0.5
    WHERE [ServiceId] = 3;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    EXEC(N'UPDATE [Services] SET [MinimumWeightKg] = 0.5
    WHERE [ServiceId] = 4;
    SELECT @@ROWCOUNT');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    EXEC(N'ALTER TABLE [Services] ADD CONSTRAINT [CK_Services_MinimumWeightKg] CHECK ([MinimumWeightKg] > 0)');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261206234942_CatalogUnitsAndServiceMinimumWeights'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261206234942_CatalogUnitsAndServiceMinimumWeights', N'8.0.34');
END;
GO

COMMIT;
GO

