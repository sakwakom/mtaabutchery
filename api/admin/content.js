import { readStore } from '../../lib/store.js';
import { verifySessionCookie } from '../../lib/security.js';
import { THEME_PRESETS, APPROVED_FONTS } from '../../lib/rules.js';

export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const session = verifySessionCookie(req);
  if (!session) return res.status(401).json({ error: 'Authentication required' });

  const store = readStore();
  if (!store.ok) return res.status(503).json({ error: store.error });

  return res.status(200).json({
    data: store.data,
    rules: { presets: Object.values(THEME_PRESETS), fonts: APPROVED_FONTS }
  });
}
