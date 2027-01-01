import { readStore } from '../lib/store.js';

export default function handler(req, res) {
  const store = readStore();
  if (!store.ok) {
    return res.status(503).json({ ok: false, error: store.error });
  }
  return res.status(200).json({ ok: true, mode: process.env.STORE_MODE || 'memory' });
}
