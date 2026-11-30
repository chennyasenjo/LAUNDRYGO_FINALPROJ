using Microsoft.Data.Sqlite;

namespace LaundryGo.API;

public static class AuthDatabase
{
    public static async Task InitializeAsync(string connectionString)
    {
        await using var connection = new SqliteConnection(connectionString);
        await connection.OpenAsync();

        await using var command = connection.CreateCommand();
        command.CommandText = """
            CREATE TABLE IF NOT EXISTS Accounts (
                UserId INTEGER PRIMARY KEY AUTOINCREMENT,
                FullName TEXT NOT NULL,
                Email TEXT NOT NULL COLLATE NOCASE UNIQUE,
                MobileNumber TEXT NOT NULL UNIQUE,
                PasswordSalt TEXT NOT NULL,
                PasswordHash TEXT NOT NULL,
                Location TEXT NOT NULL,
                CreatedAt TEXT NOT NULL
            );
            """;
        await command.ExecuteNonQueryAsync();
    }
}
