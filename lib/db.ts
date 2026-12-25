import { Pool } from "pg";

/**
 * Server-only PostgreSQL pool for Better Auth.
 *
 * The connection string comes from DATABASE_URL in the server environment
 * (/opt/intcp/.env on the VM). It must never be prefixed with NEXT_PUBLIC_
 * and this module must never be imported from client components.
 *
 * In development the pool is cached on globalThis so HMR reloads do not
 * leak connections.
 */
const globalForPool = globalThis as typeof globalThis & {
  __intcpPgPool?: Pool;
};

function createPool(): Pool {
  return new Pool({
    connectionString: process.env.DATABASE_URL,
    // Small VM: keep the pool modest. Postgres itself is bound to
    // 127.0.0.1 only (see docker-compose.yml), never public.
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export const dbPool: Pool =
  globalForPool.__intcpPgPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForPool.__intcpPgPool = dbPool;
}
