import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

import healthz from './api/healthz.js';
import readyz from './api/readyz.js';
import site from './api/site.js';
import login from './api/login.js';
import logout from './api/logout.js';
import leads from './api/leads.js';
import adminContent from './api/admin/content.js';
import adminSection from './api/admin/section.js';
import adminUpload from './api/admin/upload.js';
import adminMedia from './api/admin/media.js';
import mediaKey from './api/media/key.js';

const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 8 * 1024 * 1024;
const PUBLIC_DIR = path.join(process.cwd(), 'public');
const ADMIN_PATH = (() => {
  const raw = (process.env.ADMIN_PATH || '/bone').trim();
  const normalized = raw.startsWith('/') ? raw : `/${raw}`;
  return normalized.length > 1 ? normalized.replace(/\/+$/, '') : '/bone';
})();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function enhanceRes(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(obj));
    return res;
  };
  res.send = (buf) => { res.end(buf); return res; };
  return res;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('Invalid JSON'), { statusCode: 400 })); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  enhanceRes(res);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
    try { req.body = await readJsonBody(req); }
    catch (err) { return res.status(err.statusCode || 400).json({ error: err.message }); }
  }

  if (pathname === '/healthz' || pathname === '/api/healthz') return healthz(req, res);
  if (pathname === '/readyz') return readyz(req, res);
  if (pathname === '/api/site') return site(req, res);
  if (pathname === '/api/login') return login(req, res);
  if (pathname === '/api/logout') return logout(req, res);
  if (pathname === '/api/leads') return leads(req, res);
  if (pathname === '/api/admin/content') return adminContent(req, res);
  if (pathname === '/api/admin/section') return adminSection(req, res);
  if (pathname === '/api/admin/upload') return adminUpload(req, res);
  if (pathname === '/api/admin/media') return adminMedia(req, res);

  const mediaMatch = pathname.match(/^\/api\/media\/([a-f0-9]{32}\.(?:jpg|png))$/i);
  if (mediaMatch) {
    req.query = { key: mediaMatch[1].toLowerCase() };
    return mediaKey(req, res);
  }

  // Intentionally hide /admin so the studio path isn't guessable
  if (pathname === '/admin') {
    return res.status(404).json({ error: 'Not found' });
  }

  const routeMap = {
    '/': 'index.html',
    [ADMIN_PATH]: 'admin.html',
    '/blog': fs.existsSync(path.join(PUBLIC_DIR, 'blog.html')) ? 'blog.html' : 'index.html'
  };
  const targetFile = routeMap[pathname] || pathname.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, targetFile);
  if (!resolved.startsWith(PUBLIC_DIR) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    return res.status(404).json({ error: 'Not found' });
  }

  const ext = path.extname(resolved).toLowerCase();
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  if (pathname === ADMIN_PATH) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  fs.createReadStream(resolved).pipe(res);
});

server.readTimeout = 10_000;
server.writeTimeout = 10_000;
server.listen(PORT, () => console.log(`MtaaButchery listening on http://localhost:${PORT} (studio: ${ADMIN_PATH})`));
