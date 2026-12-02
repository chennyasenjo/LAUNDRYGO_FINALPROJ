# LaundryGo SQL Server backup and restore drill

## Purpose and safety

This runbook documents a full backup and a restore into a separate test database. It must not restore over `LGo_db` or another live database. SQL Server must be able to write to and read from the selected backup path using the SQL Server service account. Keep the `.bak` file private because it contains account and order data.

## 1. Confirm the database and choose a server path

In SSMS, connect to the same SQL Server instance used by the LaundryGo API and run:

```sql
SELECT DB_NAME() AS CurrentDatabase,
       SERVERPROPERTY('InstanceDefaultBackupPath') AS DefaultBackupPath,
       SERVERPROPERTY('InstanceDefaultDataPath') AS DefaultDataPath,
       SERVERPROPERTY('InstanceDefaultLogPath') AS DefaultLogPath;
```

If the result is not the database configured for LaundryGo, select the correct database before continuing. Choose an existing folder that the SQL Server service account can access. Do not put the backup in the Git repository.

## 2. Create and verify the backup

Replace the example `.bak` path with a valid path on the SQL Server host. Run this while connected to `master`:

```sql
BACKUP DATABASE [LGo_db]
TO DISK = N'C:\SQLBackups\LGo_db_DBMS_Drill.bak'
WITH COPY_ONLY, INIT, CHECKSUM, STATS = 10;
GO

RESTORE VERIFYONLY
FROM DISK = N'C:\SQLBackups\LGo_db_DBMS_Drill.bak'
WITH CHECKSUM;
GO
```

Save the execution date, source database, backup path, and successful `VERIFYONLY` result as evidence. `VERIFYONLY` checks backup readability; it is not a restore test.

## 3. Read logical file names

Use the same backup path:

```sql
RESTORE FILELISTONLY
FROM DISK = N'C:\SQLBackups\LGo_db_DBMS_Drill.bak';
GO
```

Record the `LogicalName` for the data and log files. Use those exact values in the next command.

## 4. Restore to a separate test database

Replace the backup path, logical names, and destination paths with values that exist on the SQL Server host. The destination MDF/LDF names must be new. This example creates `LaundryGo_RestoreTest` and does not overwrite `LGo_db`.

```sql
RESTORE DATABASE [LaundryGo_RestoreTest]
FROM DISK = N'C:\SQLBackups\LGo_db_DBMS_Drill.bak'
WITH MOVE N'LGo_db' TO N'C:\SQLData\LaundryGo_RestoreTest.mdf',
     MOVE N'LGo_db_log' TO N'C:\SQLData\LaundryGo_RestoreTest_log.ldf',
     RECOVERY, CHECKSUM, STATS = 10;
GO

DBCC CHECKDB ([LaundryGo_RestoreTest]) WITH NO_INFOMSGS;
GO

USE [LaundryGo_RestoreTest];
SELECT name FROM sys.tables ORDER BY name;
SELECT COUNT_BIG(*) AS UsersCount FROM dbo.Users;
SELECT COUNT_BIG(*) AS OrdersCount FROM dbo.Orders;
SELECT COUNT_BIG(*) AS AuditLogsCount FROM dbo.AuditLogs;
GO
```

Compare the restored table names and counts with the source database captured at backup time. Record the restore completion time, `DBCC CHECKDB` result, and count comparison. Do not include real email addresses, phone numbers, passwords, backup contents, or connection strings in the submitted evidence.

## 5. Clean up the drill database

After saving the evidence, remove only the isolated test database if it is no longer needed. Confirm the name in Object Explorer first. This does not delete the source database or backup file.

```sql
USE [master];
ALTER DATABASE [LaundryGo_RestoreTest] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
DROP DATABASE [LaundryGo_RestoreTest];
GO
```

## Drill record

| Field | Record |
|---|---|
| SQL Server instance | Fill in during drill; do not record credentials |
| Source database | `LGo_db` or the actual API database |
| Backup date/time | Fill in |
| Backup file path | Fill in; server-local path only |
| `RESTORE VERIFYONLY` | Pass/fail and date |
| Restore test database | `LaundryGo_RestoreTest` |
| `DBCC CHECKDB` | Pass/fail and date |
| Source/restored table and row-count comparison | Attach sanitized results |
| Person who performed/reviewed the drill | Fill in |

**Status:** Runbook prepared. The restore drill is not complete until the team executes it on its SQL Server and fills in the evidence above.
