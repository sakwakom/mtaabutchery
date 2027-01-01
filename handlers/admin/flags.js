import { readStoreAsync } from '../../lib/store.js';
import { verifySessionCookie } from '../../lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const session = verifySessionCookie(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized. Please sign in again.' });
  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });
  const s = store.data.settings || {};
  return res.status(200).json({
    flags: {
      blogEnabled: Boolean(s.blogEnabled),
      commerceEnabled: s.commerceEnabled !== false,
      portfolioEnabled: s.portfolioEnabled !== false
    }
  });
}
