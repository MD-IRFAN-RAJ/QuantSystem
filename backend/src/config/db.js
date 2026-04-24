import pg from 'pg';
import { env } from './env.js';
import { logger } from './logger.js';

const { Pool } = pg;

const hasExplicitPostgresConfig = Boolean(
  process.env.POSTGRES_HOST ||
  process.env.POSTGRES_PORT ||
  process.env.POSTGRES_USER ||
  process.env.POSTGRES_PASSWORD ||
  process.env.POSTGRES_DB
);

export const dbPool = new Pool({
  ...(
    hasExplicitPostgresConfig
      ? {
    host: env.postgres.host,
    port: env.postgres.port,
    user: env.postgres.user,
    password: env.postgres.password,
    database: env.postgres.database
    }
      : env.databaseUrl
        ? { connectionString: env.databaseUrl }
        : {}
  ),
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

dbPool.on('error', (err) => {
  logger.error('Unexpected postgres pool error', { message: err.message });
});

export async function query(text, params = []) {
  return dbPool.query(text, params);
}
