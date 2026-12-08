/*
  Add the optional service-photo columns required by the LaundryGo API.
  Run in the LGo_db database as a database owner / schema administrator.
  Safe to rerun; existing service data is preserved.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'dbo.Services', N'U') IS NULL
    THROW 51000, 'dbo.Services does not exist in the selected database.', 1;

BEGIN TRANSACTION;

IF COL_LENGTH(N'dbo.Services', N'PhotoContentType') IS NULL
    ALTER TABLE dbo.Services ADD PhotoContentType nvarchar(32) NULL;

IF COL_LENGTH(N'dbo.Services', N'PhotoData') IS NULL
    ALTER TABLE dbo.Services ADD PhotoData varbinary(max) NULL;

IF COL_LENGTH(N'dbo.Services', N'PhotoVersion') IS NULL
    ALTER TABLE dbo.Services ADD PhotoVersion uniqueidentifier NULL;

COMMIT TRANSACTION;

SELECT c.name AS AddedServicePhotoColumn
FROM sys.columns AS c
JOIN sys.tables AS t ON t.object_id = c.object_id
JOIN sys.schemas AS s ON s.schema_id = t.schema_id
WHERE s.name = N'dbo'
  AND t.name = N'Services'
  AND c.name IN (N'PhotoContentType', N'PhotoData', N'PhotoVersion')
ORDER BY c.name;
