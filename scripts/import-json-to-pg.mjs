import fs from 'node:fs';
import path from 'node:path';
import { writeStorePg } from '../lib/store.js';
import { getPool } from '../lib/pg.js';

const file = path.join(process.cwd(), 'data.json');
if (!fs.existsSync(file)) {
  console.error('No data.json found to import.');
  process.exit(1);
}

const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
const res = await writeStorePg(parsed);
const pool = getPool();
if (pool) await pool.end();

if (!res.ok) {
  console.error(res.error);
  process.exit(1);
}
console.log('Imported data.json into PostgreSQL successfully.');
