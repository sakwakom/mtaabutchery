import { verifySessionCookie } from '../../lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const session = verifySessionCookie(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized. Please sign in again.' });
  return res.status(200).json({
    profile: {
      email: session.email,
      role: session.role || 'owner',
      expiresAt: session.exp ? new Date(session.exp).toISOString() : null
    }
  });
}
