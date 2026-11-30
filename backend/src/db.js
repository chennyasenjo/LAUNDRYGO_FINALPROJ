import sql from 'mssql';

let poolPromise;

export function getPool() {
  if (!poolPromise) {
    const config = {
      server: process.env.DB_SERVER,
      database: process.env.DB_DATABASE,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ...(process.env.DB_PORT ? { port: Number(process.env.DB_PORT) } : {}),
      pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
      options: {
        encrypt: process.env.NODE_ENV === 'production',
        trustServerCertificate: process.env.NODE_ENV !== 'production',
        ...(!process.env.DB_PORT && process.env.DB_INSTANCE ? { instanceName: process.env.DB_INSTANCE } : {}),
      },
    };
    if (!config.server || !config.database || !config.user || !config.password) {
      throw new Error('Configure DB_SERVER, DB_DATABASE, DB_USER, and DB_PASSWORD before starting the API.');
    }
    poolPromise = new sql.ConnectionPool(config).connect().catch((error) => {
      poolPromise = undefined;
      throw error;
    });
  }
  return poolPromise;
}

export { sql };
