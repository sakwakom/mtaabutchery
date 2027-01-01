import crypto from 'node:crypto';
import { readStoreAsync, writeStoreAsync } from '../../lib/store.js';
import { verifySessionCookie, isSameOrigin } from '../../lib/security.js';
import { ALLOWED_KINDS, MAX_IMAGE_BYTES, detectImageKind, getImageDimensions, stripImageMetadata, sha256Hex, saveStrippedMediaBytesAsync } from '../../lib/media.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Blocked by CSRF origin check.' });
  const session = verifySessionCookie(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized. Please sign in again.' });

  const body = req.body || {};
  const alt = typeof body.alt === 'string' ? body.alt.trim() : '';
  const rawBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.replace(/^data:[^;]+;base64,/, '') : '';
  if (alt.length < 3 || alt.length > 240) {
    return res.status(422).json({
      error: 'Validation failed',
      errors: [{ path: 'alt', label: 'Alt text', message: 'Provide meaningful alt text (3-240 characters).' }]
    });
  }
  if (!rawBase64) return res.status(400).json({ error: 'Missing image payload (dataBase64).' });

  const rawBuf = Buffer.from(rawBase64, 'base64');
  if (!rawBuf.length || rawBuf.length > MAX_IMAGE_BYTES) {
    return res.status(413).json({ error: `Image must be between 1 byte and ${MAX_IMAGE_BYTES} bytes.` });
  }
  const kind = detectImageKind(rawBuf);
  if (!kind || !ALLOWED_KINDS[kind]) {
    return res.status(415).json({ error: 'Unsupported media type. Only JPEG and PNG magic bytes are allowed.' });
  }

  const strippedBytes = stripImageMetadata(rawBuf, kind);
  const { width, height } = getImageDimensions(strippedBytes, kind);
  const sha256 = sha256Hex(strippedBytes);
  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });

  store.data.media = Array.isArray(store.data.media) ? store.data.media : [];
  const duplicate = store.data.media.find((m) => m.sha256 === sha256);
  if (duplicate) {
    return res.status(409).json({
      error: 'Duplicate image already exists in the media library.',
      existing: duplicate
    });
  }

  const spec = ALLOWED_KINDS[kind];
  const storageKey = `${crypto.randomBytes(16).toString('hex')}${spec.ext}`;
  const savedBytes = await saveStrippedMediaBytesAsync(storageKey, strippedBytes);
  if (!savedBytes.ok) return res.status(500).json({ error: savedBytes.error });

  const record = {
    id: `med-${crypto.randomUUID().slice(0, 8)}`,
    storageKey,
    key: storageKey,
    url: `/api/media/${storageKey}`,
    mime: spec.mime,
    mimeType: spec.mime,
    sizeBytes: strippedBytes.length,
    width,
    height,
    sha256,
    alt,
    originalName: typeof body.filename === 'string' ? body.filename.slice(0, 120) : storageKey,
    exifStripped: true,
    storageMode: savedBytes.mode || 'local',
    createdAt: new Date().toISOString()
  };

  store.data.media.unshift(record);
  const persisted = await writeStoreAsync(store.data);
  if (!persisted.ok) return res.status(500).json({ error: persisted.error });
  return res.status(201).json({ ok: true, media: record });
}
