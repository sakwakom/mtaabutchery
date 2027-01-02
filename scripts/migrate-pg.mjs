import fs from 'node:fs';
import path from 'node:path';
import { getPool } from '../lib/pg.js';

const dir = path.join(process.cwd(), 'db', 'migrations');
const pool = getPool();
if (!pool) {
  console.error('DATABASE_URL is required to run migrations.');
  process.exit(1);
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
const client = await pool.connect();
let currentFile = '';
try {
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (filename TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
  for (const file of files) {
    currentFile = file;
    const seen = await client.query('SELECT 1 FROM schema_migrations WHERE filename = $1', [file]);
    if (seen.rowCount) {
      console.log(`skip ${file}`);
      continue;
    }
    const sql = fs.readFileSync(path.join(dir, file), 'utf8').replace(/^\uFEFF/, '');
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
    await client.query('COMMIT');
    console.log(`applied ${file}`);
  }
} catch (err) {
  await client.query('ROLLBACK').catch(() => {});
  console.error(`${currentFile ? currentFile + ': ' : ''}${err.message}`);
  process.exit(1);
} finally {
  client.release();
  await pool.end();
}
