import crypto from 'node:crypto';
import { readMediaBytesAsync } from '../../lib/media.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).json({ error: 'Method not allowed' });
  const key = String(req.query?.key || '');
  if (!/^[a-f0-9]{32}\.(jpg|png)$/.test(key)) return res.status(400).json({ error: 'Invalid media key.' });
  const loaded = await readMediaBytesAsync(key);
  if (!loaded.ok) return res.status(404).json({ error: 'Not found' });

  const buf = Buffer.isBuffer(loaded.bytes) ? loaded.bytes : Buffer.from(loaded.bytes);
  const etag = `"${crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32)}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Content-Type', key.endsWith('.png') ? 'image/png' : 'image/jpeg');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

  // Conditional request fast-path (304) — never mutate Range headers on images
  const inm = String(req.headers['if-none-match'] || '').trim();
  if (inm && (inm === etag || inm === '*')) {
    res.statusCode = 304;
    return res.end();
  }

  res.setHeader('Content-Length', String(buf.length));
  res.statusCode = 200;
  if (req.method === 'HEAD') return res.end();
  return res.end(buf);
}
