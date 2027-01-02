import pg from 'pg';

const { Pool } = pg;

let pool = null;

function createMockPool() {
  return {
    query: async () => ({ rows: [], rowCount: 0 }),
    connect: async () => ({
      query: async () => ({ rows: [], rowCount: 0 }),
      release: () => {}
    }),
    on: () => {},
    end: async () => {}
  };
}

export function stripChannelBinding(connStr) {
  const raw = String(connStr || '').trim();
  if (!raw) return '';
  try {
    const u = new URL(raw);
    u.searchParams.delete('channel_binding');
    return u.toString();
  } catch {
    return raw
      .replace(/([?&])channel_binding=[^&]*&?/gi, (_m, sep) => (sep === '?' ? '?' : ''))
      .replace(/[?&]$/, '');
  }
}

export function getDatabaseUrl() {
  const url = String(process.env.DATABASE_URL || '').trim();
  if (!url) return '';
  if (/replace-with|example\.invalid|localhost:5432\/your_db/i.test(url)) {
    throw new Error('DATABASE_URL contains a placeholder value; set a real PostgreSQL connection string.');
  }
  return stripChannelBinding(url);
}

export function hasPostgresConfig() {
  return Boolean(String(process.env.DATABASE_URL || '').trim());
}

export function getPool() {
  if (pool) return pool;
  let connectionString = '';
  try {
    connectionString = getDatabaseUrl();
  } catch (err) {
    console.warn('[AI Studio] DB not connected — mock active:', err.message);
    pool = createMockPool();
    return pool;
  }
  if (!connectionString) return null;

  const needsSsl =
    process.env.PGSSLMODE === 'require' ||
    /sslmode=require/i.test(connectionString) ||
    (process.env.NODE_ENV === 'production' && !/localhost|127\.0\.0\.1/i.test(connectionString));

  try {
    pool = new Pool({
      connectionString,
      max: Number(process.env.PG_POOL_MAX || (process.env.VERCEL ? 3 : 10)),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: Number(process.env.PG_CONNECT_TIMEOUT_MS || 10_000),
      ssl: needsSsl ? { rejectUnauthorized: process.env.PG_SSL_REJECT_UNAUTHORIZED !== 'false' } : undefined
    });

    pool.on('error', (err) => {
      console.error('[pg] unexpected idle client error:', err.message);
    });
  } catch (err) {
    console.warn('[AI Studio] DB not connected — mock active:', err.message);
    pool = createMockPool();
  }

  return pool;
}

export async function checkPgReady() {
  const p = getPool();
  if (!p) return { ok: false, error: 'DATABASE_URL is not configured.' };
  const client = await p.connect();
  try {
    await client.query('SELECT 1 AS ok');
    return { ok: true };
  } finally {
    client.release();
  }
}
