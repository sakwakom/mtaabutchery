import { isSameOrigin } from '../lib/security.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Cross-origin request blocked' });
  res.setHeader('Set-Cookie', 'mtaa_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  return res.status(200).json({ ok: true });
}
