import { readStore, writeStore } from '../../lib/store.js';
import { verifySessionCookie, isSameOrigin } from '../../lib/security.js';
import { findMediaUsage, deleteMediaBytes } from '../../lib/media.js';

export default function handler(req, res) {
  const session = verifySessionCookie(req);
  if (!session) return res.status(401).json({ error: 'Authentication required' });
  const store = readStore();
  if (!store.ok) return res.status(503).json({ error: store.error });
  store.data.media = Array.isArray(store.data.media) ? store.data.media : [];

  if (req.method === 'GET') {
    return res.status(200).json({
      media: store.data.media.map((m) => {
        const usedIn = findMediaUsage(store.data, m.id);
        return { ...m, inUse: usedIn.length > 0, usedIn };
      })
    });
  }

  if (req.method === 'DELETE') {
    if (!isSameOrigin(req)) return res.status(403).json({ error: 'Cross-origin request blocked' });
    const id = req.query?.id || req.body?.id;
    if (!id) return res.status(400).json({ error: 'Missing media id.' });
    const idx = store.data.media.findIndex((m) => m.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Media item not found.' });
    const usedIn = findMediaUsage(store.data, id);
    if (usedIn.length > 0) return res.status(409).json({ error: 'Cannot delete media that is currently in use.', usedIn });
    const [removed] = store.data.media.splice(idx, 1);
    deleteMediaBytes(removed.storageKey);
    const persisted = writeStore(store.data);
    if (!persisted.ok) return res.status(500).json({ error: persisted.error });
    return res.status(200).json({ ok: true, deletedId: id });
  }
  return res.status(405).json({ error: 'Method not allowed' });
}
