import { hasPostgresConfig, checkPgReady } from '../lib/pg.js';

export default async function handler(req, res) {
  if (!hasPostgresConfig()) {
    return res.status(503).json({ ok: false, reason: 'DATABASE_URL not configured' });
  }
  try {
    const pg = await checkPgReady();
    if (!pg.ok) return res.status(503).json({ ok: false, reason: pg.error });
    return res.status(200).json({ ok: true, db: 'postgresql' });
  } catch (err) {
    return res.status(503).json({ ok: false, reason: err.message });
  }
}
