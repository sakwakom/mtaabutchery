import { getPool } from '../lib/pg.js';
import { defaultData, writeStorePg } from '../lib/store.js';

const force = process.argv.includes('--force');
const pool = getPool();
if (!pool) {
  console.error('DATABASE_URL is required to seed PostgreSQL.');
  process.exit(1);
}

try {
  const existing = await pool.query('SELECT id FROM site_state WHERE id = 1');
  if (existing.rowCount && !force) {
    console.log('Database already seeded (site_state row 1 exists). Pass --force to overwrite with default reference seed.');
    process.exit(0);
  }
  const res = await writeStorePg(defaultData());
  if (!res.ok) {
    console.error('Seed failed:', res.error);
    process.exit(1);
  }
  console.log('Seeded Neon PostgreSQL with MtaaButchery v2.9 reference catalog (8 categories + empty promoOnly, 14 products, branch, offers, site wording).');
} catch (err) {
  console.error('Seed failed:', err.message);
  if (/relation "site_state" does not exist/i.test(err.message)) {
    console.error('Run migrations first: npm run db:migrate');
  }
  process.exit(1);
} finally {
  await pool.end();
}
