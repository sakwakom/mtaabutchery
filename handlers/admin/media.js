import { readStoreAsync, writeStoreAsync } from '../../lib/store.js';
import { verifySessionCookie, isSameOrigin, allowed } from '../../lib/security.js';
import { findMediaUsage, deleteMediaBytesAsync } from '../../lib/media.js';
import { nonNilArray } from '../../lib/domain.js';

export default async function handler(req, res) {
  const session = verifySessionCookie(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized. Please sign in again.' });
  const role = session.role || 'owner';
  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });
  store.data.media = nonNilArray(store.data.media);

  if (req.method === 'GET') {
    if (!allowed(role, 'content:read')) return res.status(403).json({ error: 'Insufficient permissions.' });
    return res.status(200).json({
      media: store.data.media.map((m) => {
        const usedIn = nonNilArray(findMediaUsage(store.data, m.id));
        return { ...m, inUse: usedIn.length > 0, usedIn };
      })
    });
  }

  if (req.method === 'DELETE') {
    if (!isSameOrigin(req)) return res.status(403).json({ error: 'Blocked by CSRF origin check.' });
    if (!allowed(role, 'media:delete')) return res.status(403).json({ error: 'Insufficient permissions.' });
    const bulkUnused = Boolean(req.body?.bulkUnused);
    if (bulkUnused) {
      const kept = [];
      const deletedIds = [];
      for (const m of store.data.media) {
        const usedIn = findMediaUsage(store.data, m.id);
        if (usedIn.length > 0) kept.push(m);
        else {
          await deleteMediaBytesAsync(m.storageKey || m.key);
          deletedIds.push(m.id);
        }
      }
      store.data.media = kept;
      const persisted = await writeStoreAsync(store.data);
      if (!persisted.ok) return res.status(500).json({ error: persisted.error });
      return res.status(200).json({ ok: true, deletedIds, keptCount: kept.length });
    }

    const id = req.query?.id || req.body?.id;
    if (!id) return res.status(400).json({ error: 'Missing media id.' });
    const idx = store.data.media.findIndex((m) => m.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Media item not found.' });
    const usedIn = findMediaUsage(store.data, id);
    if (usedIn.length > 0) {
      return res.status(409).json({
        error: 'Cannot delete media that is currently in use.',
        usedIn
      });
    }
    const [removed] = store.data.media.splice(idx, 1);
    await deleteMediaBytesAsync(removed.storageKey || removed.key);
    const persisted = await writeStoreAsync(store.data);
    if (!persisted.ok) return res.status(500).json({ error: persisted.error });
    return res.status(200).json({ ok: true, deletedId: id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
