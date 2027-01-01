import { isSameOrigin, clearSessionCookie, revokeSessionCookie } from '../lib/security.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Blocked by CSRF origin check.' });
  revokeSessionCookie(req);
  res.setHeader('Set-Cookie', clearSessionCookie(req));
  return res.status(200).json({ ok: true });
}
