import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getPool, hasPostgresConfig } from './pg.js';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_KINDS = {
  jpeg: { ext: '.jpg', mime: 'image/jpeg' },
  png: { ext: '.png', mime: 'image/png' }
};

export function detectImageKind(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return 'png';
  return null;
}

export function getImageDimensions(buf, kind) {
  if (!Buffer.isBuffer(buf)) return { width: null, height: null };
  try {
    if (kind === 'png' && buf.length >= 24) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    if (kind === 'jpeg') {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) break;
        const marker = buf[i + 1];
        if (marker === 0xda || marker === 0xd9) break;
        const segLen = buf.readUInt16BE(i + 2);
        if (segLen < 2) break;
        if ([0xc0, 0xc1, 0xc2, 0xc3].includes(marker) && i + 8 < buf.length) {
          return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
        }
        i += 2 + segLen;
      }
    }
  } catch {}
  return { width: null, height: null };
}

export function stripJpegMetadata(buf) {
  let i = 2;
  let orientation = 1;
  while (i + 3 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker >= 0xd0 && marker <= 0xd7) { i += 2; continue; }
    const segLen = buf.readUInt16BE(i + 2);
    if (segLen < 2 || i + 2 + segLen > buf.length) break;
    if (marker === 0xe1 && segLen >= 10 && buf.subarray(i + 4, i + 10).toString('ascii') === 'Exif\0\0') {
      const tiffStart = i + 10;
      const le = buf.subarray(tiffStart, tiffStart + 2).toString('ascii') === 'II';
      const read16 = (off) => (le ? buf.readUInt16LE(off) : buf.readUInt16BE(off));
      const read32 = (off) => (le ? buf.readUInt32LE(off) : buf.readUInt32BE(off));
      try {
        const ifd0 = tiffStart + read32(tiffStart + 4);
        const count = read16(ifd0);
        for (let n = 0; n < count; n++) {
          const entry = ifd0 + 2 + n * 12;
          if (entry + 12 > i + 2 + segLen) break;
          if (read16(entry) === 0x0112) { orientation = read16(entry + 8); break; }
        }
      } catch {}
    }
    i += 2 + segLen;
  }

  const parts = [Buffer.from([0xff, 0xd8])];
  if (orientation >= 1 && orientation <= 8) {
    const exif = Buffer.alloc(16);
    exif.write('Exif\0\0', 0, 'ascii');
    exif.write('MM', 6, 'ascii');
    exif.writeUInt16BE(42, 8);
    exif.writeUInt32BE(8, 10);
    exif.writeUInt16BE(1, 12);
    const entry = Buffer.alloc(12);
    entry.writeUInt16BE(0x0112, 0);
    entry.writeUInt16BE(3, 2);
    entry.writeUInt32BE(1, 4);
    entry.writeUInt16BE(orientation, 8);
    const payload = Buffer.concat([exif, entry, Buffer.alloc(4)]);
    const header = Buffer.alloc(4);
    header.writeUInt16BE(0xffe1, 0);
    header.writeUInt16BE(payload.length + 2, 2);
    parts.push(header, payload);
  }

  i = 2;
  while (i + 1 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    if (marker === 0xd9) { parts.push(Buffer.from([0xff, 0xd9])); break; }
    if (marker === 0xda) { parts.push(buf.subarray(i)); break; }
    if (marker >= 0xd0 && marker <= 0xd7) { parts.push(Buffer.from([0xff, marker])); i += 2; continue; }
    if (i + 3 >= buf.length) break;
    const segLen = buf.readUInt16BE(i + 2);
    const segEnd = i + 2 + segLen;
    if (segLen < 2 || segEnd > buf.length) break;
    const isMeta = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMeta) parts.push(buf.subarray(i, segEnd));
    i = segEnd;
  }
  return Buffer.concat(parts);
}

export function stripPngMetadata(buf) {
  const chunks = [buf.subarray(0, 8)];
  let offset = 8;
  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > buf.length) break;
    if (['IHDR', 'IDAT', 'IEND', 'PLTE', 'tRNS'].includes(type)) chunks.push(buf.subarray(offset, chunkEnd));
    offset = chunkEnd;
    if (type === 'IEND') break;
  }
  return Buffer.concat(chunks);
}

export function stripImageMetadata(buf, kind) {
  if (kind === 'jpeg') return stripJpegMetadata(buf);
  if (kind === 'png') return stripPngMetadata(buf);
  throw new Error('Unsupported image kind');
}

export function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function findMediaUsage(data, mediaId) {
  const usedIn = [];
  if (!mediaId || !data) return usedIn;
  const branding = data.branding || {};
  if (branding.logoMediaId === mediaId) usedIn.push('branding:logo');
  if (branding.faviconMediaId === mediaId) usedIn.push('branding:favicon');
  if (data.menus?.spotlight?.mediaId === mediaId) usedIn.push('menus:spotlight');
  for (const c of data.categories || []) {
    if (c.imageMediaId === mediaId) usedIn.push(`category:${c.slug || c.id}`);
  }
  for (const p of data.products || []) {
    const ids = new Set([p.primaryMediaId, p.imageMediaId, ...(Array.isArray(p.imageIds) ? p.imageIds : [])].filter(Boolean));
    if (ids.has(mediaId)) usedIn.push(`product:${p.id}`);
  }
  for (const pkg of data.offerPackages || []) {
    if (pkg.imageMediaId === mediaId) usedIn.push(`offerPackage:${pkg.id}`);
  }
  for (const page of data.pages || []) {
    if (page.shareImageMediaId === mediaId) usedIn.push(`page:${page.slug || page.id}`);
    for (const sec of page.sections || []) {
      if (sec.imageMediaId === mediaId) usedIn.push(`page:${page.slug || page.id}#${sec.id || 'section'}`);
      for (const item of sec.items || []) {
        if (item.imageMediaId === mediaId) usedIn.push(`page:${page.slug || page.id}#item:${item.id || ''}`);
      }
    }
  }
  for (const post of data.posts || []) {
    if (post.heroMediaId === mediaId || post.shareImageMediaId === mediaId) usedIn.push(`post:${post.slug || post.id}`);
    for (const blk of post.blocks || []) {
      if (blk.mediaId === mediaId) usedIn.push(`post:${post.slug || post.id}#block:${blk.id || ''}`);
    }
  }
  return usedIn;
}

export function saveStrippedMediaBytes(storageKey, bytes) {
  const mode = process.env.MEDIA_STORAGE_MODE || 'local';
  if (mode === 'memory') {
    globalThis.__mtaaMediaMem ??= new Map();
    globalThis.__mtaaMediaMem.set(storageKey, Buffer.from(bytes));
    return { ok: true, mode: 'memory' };
  }
  const uploadDir = path.resolve(process.cwd(), 'uploads');
  const resolved = path.resolve(uploadDir, path.basename(storageKey));
  if (!resolved.startsWith(uploadDir + path.sep)) {
    return { ok: false, error: 'Invalid storage path.' };
  }
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
    const tmp = `${resolved}.tmp`;
    fs.writeFileSync(tmp, bytes);
    fs.renameSync(tmp, resolved);
    return { ok: true, mode: 'local', path: resolved };
  } catch (err) {
    return { ok: false, error: `Media write failed: ${err.message}` };
  }
}

export function readMediaBytes(storageKey) {
  const mode = process.env.MEDIA_STORAGE_MODE || 'local';
  if (mode === 'memory') {
    const buf = globalThis.__mtaaMediaMem?.get(storageKey);
    return buf ? { ok: true, bytes: buf } : { ok: false, error: 'Not found' };
  }
  const uploadDir = path.resolve(process.cwd(), 'uploads');
  const resolved = path.resolve(uploadDir, path.basename(storageKey));
  if (!resolved.startsWith(uploadDir + path.sep) || !fs.existsSync(resolved)) {
    return { ok: false, error: 'Not found' };
  }
  return { ok: true, bytes: fs.readFileSync(resolved) };
}

export function deleteMediaBytes(storageKey) {
  const mode = process.env.MEDIA_STORAGE_MODE || 'local';
  if (mode === 'memory') {
    globalThis.__mtaaMediaMem?.delete(storageKey);
    return { ok: true };
  }
  const uploadDir = path.resolve(process.cwd(), 'uploads');
  const resolved = path.resolve(uploadDir, path.basename(storageKey));
  if (resolved.startsWith(uploadDir + path.sep) && fs.existsSync(resolved)) fs.unlinkSync(resolved);
  return { ok: true };
}

// Async durable media adapter: uses PostgreSQL media_bytes when MEDIA_STORAGE_MODE=postgres (v2.8 §3)
export async function saveStrippedMediaBytesAsync(storageKey, bytes) {
  if (process.env.MEDIA_STORAGE_MODE === 'postgres' && hasPostgresConfig()) {
    try {
      const pool = getPool();
      await pool.query(
        'INSERT INTO media_bytes (storage_key, bytes) VALUES ($1, $2) ON CONFLICT (storage_key) DO UPDATE SET bytes = EXCLUDED.bytes',
        [storageKey, Buffer.from(bytes)]
      );
      return { ok: true, mode: 'postgres' };
    } catch (err) {
      return { ok: false, error: `PostgreSQL media write failed: ${err.message}` };
    }
  }
  return saveStrippedMediaBytes(storageKey, bytes);
}

export async function readMediaBytesAsync(storageKey) {
  if (process.env.MEDIA_STORAGE_MODE === 'postgres' && hasPostgresConfig()) {
    try {
      const pool = getPool();
      const { rows } = await pool.query('SELECT bytes FROM media_bytes WHERE storage_key = $1', [storageKey]);
      if (!rows.length) return { ok: false, error: 'Not found' };
      return { ok: true, bytes: rows[0].bytes };
    } catch (err) {
      return { ok: false, error: `PostgreSQL media read failed: ${err.message}` };
    }
  }
  return readMediaBytes(storageKey);
}

export async function deleteMediaBytesAsync(storageKey) {
  if (process.env.MEDIA_STORAGE_MODE === 'postgres' && hasPostgresConfig()) {
    try {
      const pool = getPool();
      await pool.query('DELETE FROM media_bytes WHERE storage_key = $1', [storageKey]);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: `PostgreSQL media delete failed: ${err.message}` };
    }
  }
  return deleteMediaBytes(storageKey);
}

