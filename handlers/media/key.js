import { readMediaBytesAsync } from '../../lib/media.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const key = String(req.query?.key || '');
  if (!/^[a-f0-9]{32}\.(jpg|png)$/.test(key)) return res.status(400).json({ error: 'Invalid media key.' });
  const loaded = await readMediaBytesAsync(key);
  if (!loaded.ok) return res.status(404).json({ error: 'Not found' });
  res.setHeader('Content-Type', key.endsWith('.png') ? 'image/png' : 'image/jpeg');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.status(200).send(loaded.bytes);
}
