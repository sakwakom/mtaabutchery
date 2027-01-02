import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import healthz from '../handlers/healthz.js';
import readyz from '../handlers/readyz.js';
import site from '../handlers/site.js';
import login from '../handlers/login.js';
import logout from '../handlers/logout.js';
import leads from '../handlers/leads.js';
import newsletter from '../handlers/newsletter.js';
import sitemap from '../handlers/sitemap.js';
import search from '../handlers/search.js';
import adminContent from '../handlers/admin/content.js';
import adminSection from '../handlers/admin/section.js';
import adminUpload from '../handlers/admin/upload.js';
import adminMedia from '../handlers/admin/media.js';
import adminActivity from '../handlers/admin/activity.js';
import adminFlags from '../handlers/admin/flags.js';
import adminProfile from '../handlers/admin/profile.js';
import adminPreview from '../handlers/admin/preview.js';
import mediaKey from '../handlers/media/key.js';
import { readStoreAsync } from './store.js';
import { isWholeSegmentRoute, isPostPublic, escapeHtml, safeUrl, slugify } from './domain.js';
import {
  renderShellPage,
  render404Page,
  render500Page,
  renderCmsPageHtml,
  renderBlogPostHtml,
  renderProductPageHtml,
  injectHomeMetaHtml,
  resolveShareImage
} from './render.js';

const MAX_BODY_BYTES = 8 * 1024 * 1024;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');
const HOME_HTML_FILE = path.resolve(ROOT_DIR, 'public', 'index.html');
const ADMIN_HTML_FILE = path.resolve(ROOT_DIR, 'views', 'admin.html');
export const ADMIN_PATH = (() => {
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
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2'
};

function enhanceRes(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(obj));
    return res;
  };
  res.send = (buf) => { res.end(buf); return res; };
  res.html = (code, html) => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(html);
    return res;
  };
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

function resolveSiteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  return `${proto}://${host}`;
}

export function resolveRequestPath(req, parsedUrl = new URL(req.url || '/', `http://${req.headers?.host || 'localhost'}`)) {
  const candidates = [];
  if (req.query?.__path) {
    if (Array.isArray(req.query.__path)) candidates.push(...req.query.__path);
    else candidates.push(req.query.__path);
  }
  candidates.push(...parsedUrl.searchParams.getAll('__path'));
  for (const h of ['x-vercel-original-url', 'x-forwarded-uri', 'x-invoke-path', 'x-matched-path']) {
    const val = req.headers?.[h];
    if (val) candidates.push(String(val).split('?')[0]);
  }
  candidates.push(parsedUrl.pathname);

  let rawPath = candidates
    .map((v) => String(v || '').trim())
    .find((v) => v && v !== '/api/index' && v !== 'api/index') || '/';
  if (!rawPath.startsWith('/')) rawPath = `/${rawPath}`;
  return rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
}

export async function handleRequest(req, res) {
  enhanceRes(res);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (process.env.FORCE_HTTPS === '1') {
    const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
    if (proto === 'http') {
      const target = `${resolveSiteUrl(req)}${req.url || '/'}`;
      res.writeHead(301, { Location: target });
      return res.end();
    }
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  // Support Vercel rewrite pass-through without /api/index self-clobbering
  const pathname = resolveRequestPath(req, parsedUrl);

  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method) && req.body === undefined) {
    try { req.body = await readJsonBody(req); }
    catch (err) { return res.status(err.statusCode || 400).json({ error: err.message }); }
  }

  try {
    if (pathname === '/healthz' || pathname === '/api/healthz') return await healthz(req, res);
    if (pathname === '/readyz' || pathname === '/api/readyz') return await readyz(req, res);
    if (pathname === '/api/site') return await site(req, res);
    if (pathname === '/api/login') return await login(req, res);
    if (pathname === '/api/logout') return await logout(req, res);
    if (pathname === '/api/leads') return await leads(req, res);
    if (pathname === '/api/newsletter') return await newsletter(req, res);
    if (pathname === '/api/search') return await search(req, res);
    if (pathname === '/api/sitemap' || pathname === '/sitemap.xml') return await sitemap(req, res);
    if (pathname === '/api/admin/content') return await adminContent(req, res);
    if (pathname === '/api/admin/section') return await adminSection(req, res);
    if (pathname === '/api/admin/upload') return await adminUpload(req, res);
    if (pathname === '/api/admin/media') return await adminMedia(req, res);
    if (pathname === '/api/admin/activity') return await adminActivity(req, res);
    if (pathname === '/api/admin/flags') return await adminFlags(req, res);
    if (pathname === '/api/admin/profile') return await adminProfile(req, res);

    if (isWholeSegmentRoute(pathname, '/api/admin/preview') && pathname !== '/api/admin/preview') {
      req.query = { id: decodeURIComponent(pathname.slice('/api/admin/preview/'.length)) };
      return await adminPreview(req, res);
    }

    const mediaMatch = pathname.match(/^\/api\/media\/([a-f0-9]{32}\.(?:jpg|png))$/i);
    if (mediaMatch) {
      req.query = { key: mediaMatch[1].toLowerCase() };
      return await mediaKey(req, res);
    }

    // Intentionally hide /admin and /admin.html so the studio path isn't guessable
    if (isWholeSegmentRoute(pathname, '/admin') || pathname.toLowerCase() === '/admin.html') {
      const store = await readStoreAsync().catch(() => ({ ok: false }));
      return res.html(404, render404Page(store.ok ? store.data.theme : null));
    }

    // Permanent Product Pages at /products/:slug and /item/:id (keeps every variant URL live)
    if ((isWholeSegmentRoute(pathname, '/products') && pathname !== '/products') || (isWholeSegmentRoute(pathname, '/item') && pathname !== '/item')) {
      const store = await readStoreAsync();
      if (!store.ok) return res.status(503).send('Service temporarily unavailable');
      const d = store.data;
      const prefixLen = isWholeSegmentRoute(pathname, '/item') ? '/item/'.length : '/products/'.length;
      const slug = decodeURIComponent(pathname.slice(prefixLen));
      const prod = (d.products || []).find((p) => !p.archived && (p.slug === slug || p.id === slug));
      if (!prod) return res.html(404, render404Page(d.theme, d.branding?.siteName, Boolean(d.settings?.blogEnabled)));
      return res.html(200, renderProductPageHtml(prod, d, resolveSiteUrl(req)));
    }

    // Whole-segment /blog, /blog/category/:cat, and /blog/:slug strictly gated on settings.blogEnabled
    if (isWholeSegmentRoute(pathname, '/blog')) {
      const store = await readStoreAsync();
      if (!store.ok) return res.status(503).send('Service temporarily unavailable');
      const d = store.data;
      const siteName = d.branding?.siteName || 'MtaaButchery';
      if (!d.settings?.blogEnabled) {
        return res.html(404, render404Page(d.theme, siteName, false));
      }
      const publishedPosts = (d.posts || [])
        .filter((p) => isPostPublic(p))
        .sort((a, b) => Date.parse(b.publishAt || 0) - Date.parse(a.publishAt || 0));

      if (pathname === '/blog' || isWholeSegmentRoute(pathname, '/blog/category')) {
        const activeCatSlug = isWholeSegmentRoute(pathname, '/blog/category')
          ? decodeURIComponent(pathname.slice('/blog/category/'.length))
          : '';
        const cats = [...new Set(publishedPosts.map((p) => p.category || 'Guides'))];
        const filtered = activeCatSlug
          ? publishedPosts.filter((p) => slugify(p.category || 'Guides') === activeCatSlug)
          : publishedPosts;
        const catFilterHtml = cats.length > 1
          ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:16px 0">
              <a href="/blog" class="btn ${!activeCatSlug ? 'btn-primary' : 'btn-secondary'} btn-sm">All</a>
              ${cats.map((c) => {
                const s = slugify(c);
                return `<a href="/blog/category/${encodeURIComponent(s)}" class="btn ${activeCatSlug === s ? 'btn-primary' : 'btn-secondary'} btn-sm">${escapeHtml(c)}</a>`;
              }).join('')}
            </div>`
          : '';
        const listHtml = filtered.length
          ? `<div class="blog-grid">${filtered.map((p) => `
              <article class="card-ui blog-card">
                <p class="eyebrow">${escapeHtml(p.category || 'Guides')} · ${escapeHtml((p.publishAt || '').slice(0, 10))}</p>
                <h2><a href="/blog/${encodeURIComponent(p.slug)}">${escapeHtml(p.title)}</a></h2>
                <p class="muted-copy">${escapeHtml(p.excerpt || '')}</p>
                <a href="/blog/${encodeURIComponent(p.slug)}" class="text-accent link-strong">Read guide &rarr;</a>
              </article>`).join('')}</div>`
          : `<div class="empty-state-box"><p class="muted-copy">No journal posts published yet.</p></div>`;
        const activeCatLabel = activeCatSlug
          ? (cats.find((c) => slugify(c) === activeCatSlug) || activeCatSlug)
          : '';
        const mediaMap = new Map((d.media || []).map((m) => [m.id, m]));
        const leadPost = filtered.find((p) => p.featured) || filtered[0] || null;
        const leadMedia = leadPost ? (mediaMap.get(leadPost.shareImageMediaId) || mediaMap.get(leadPost.heroMediaId) || null) : null;
        const blogShareImg = resolveShareImage(leadMedia, leadPost?.heroImageUrl || '', resolveSiteUrl(req));
        const blogTitle = activeCatLabel
          ? `${activeCatLabel} — Butcher's Journal — ${siteName}`
          : `Butcher's Journal — ${siteName}`;
        const blogDesc = activeCatLabel
          ? `${activeCatLabel} guides, cut tips, and nyama choma recipes from ${siteName} in Nairobi.`
          : `Guides, dry-aging tips, and nyama choma recipes from ${siteName} in Nairobi.`;
        return res.html(200, renderShellPage({
          title: blogTitle,
          description: blogDesc,
          canonicalUrl: `${resolveSiteUrl(req)}${pathname}`,
          siteUrl: resolveSiteUrl(req),
          ogImage: blogShareImg.url,
          ogImageAlt: blogShareImg.alt || blogTitle,
          ogImageWidth: blogShareImg.width,
          ogImageHeight: blogShareImg.height,
          ogImageType: blogShareImg.mimeType,
          theme: d.theme,
          siteName,
          blogEnabled: true,
          bodyHtml: `<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / ${activeCatLabel ? `<a href="/blog">Journal</a> / <span>${escapeHtml(activeCatLabel)}</span>` : '<span>Journal</span>'}</nav><p class="eyebrow">Butcher's Journal</p><h1 class="display-title">${activeCatLabel ? escapeHtml(activeCatLabel) : 'Cuts, fire &amp; counter notes.'}</h1>${catFilterHtml}${listHtml}`
        }));
      }

      const slug = decodeURIComponent(pathname.slice('/blog/'.length));
      const post = publishedPosts.find((p) => p.slug === slug);
      if (post) {
        return res.html(200, renderBlogPostHtml(post, publishedPosts, d, resolveSiteUrl(req), false));
      }
      const redir = (d.redirects || []).find((r) => r.from === pathname);
      if (redir) {
        res.writeHead(Number(redir.statusCode || 301), { Location: safeUrl(redir.to, '/blog') });
        return res.end();
      }
      return res.html(404, render404Page(d.theme, siteName, true));
    }

    // Custom published CMS pages at /p/:slug
    if (isWholeSegmentRoute(pathname, '/p') && pathname !== '/p') {
      const store = await readStoreAsync();
      if (!store.ok) return res.status(503).send('Service temporarily unavailable');
      const d = store.data;
      const redir = (d.redirects || []).find((r) => r.from === pathname);
      if (redir) {
        res.writeHead(Number(redir.statusCode || 301), { Location: safeUrl(redir.to, '/') });
        return res.end();
      }
      const slug = decodeURIComponent(pathname.slice('/p/'.length));
      const pg = (d.pages || []).find((p) => !p.archived && p.status === 'published' && p.slug === slug);
      if (!pg) return res.html(404, render404Page(d.theme, d.branding?.siteName, Boolean(d.settings?.blogEnabled)));
      return res.html(200, renderCmsPageHtml(pg, d, resolveSiteUrl(req), false));
    }

    // Never expose backup files
    if (pathname.endsWith('.bak')) {
      return res.status(404).send('Not found');
    }

    if (pathname === '/') {
      const homeFile = fs.existsSync(HOME_HTML_FILE)
        ? HOME_HTML_FILE
        : path.resolve(process.cwd(), 'public', 'index.html');
      if (fs.existsSync(homeFile)) {
        let html = fs.readFileSync(homeFile, 'utf8');
        const store = await readStoreAsync().catch(() => ({ ok: false }));
        if (store.ok) {
          html = injectHomeMetaHtml(html, store.data, resolveSiteUrl(req));
        }
        res.setHeader('Cache-Control', 'no-cache');
        return res.html(200, html);
      }
    }

    if (pathname === ADMIN_PATH) {
      const adminFile = fs.existsSync(ADMIN_HTML_FILE)
        ? ADMIN_HTML_FILE
        : path.resolve(process.cwd(), 'views', 'admin.html');
      if (!fs.existsSync(adminFile)) {
        const store = await readStoreAsync().catch(() => ({ ok: false }));
        return res.html(404, render404Page(store.ok ? store.data.theme : null));
      }
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      return res.html(200, fs.readFileSync(adminFile, 'utf8'));
    }

    const targetFile = pathname.replace(/^\/+/, '');
    const resolved = path.resolve(PUBLIC_DIR, targetFile);
    if (!resolved.startsWith(PUBLIC_DIR + path.sep) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
      const store = await readStoreAsync().catch(() => ({ ok: false }));
      return res.html(404, render404Page(store.ok ? store.data.theme : null));
    }

    const ext = path.extname(resolved).toLowerCase();
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    if (ext === '.html') {
      res.setHeader('Cache-Control', 'no-cache');
    }
    fs.createReadStream(resolved).pipe(res);
  } catch (err) {
    console.error('[server] unhandled error:', err.message);
    if (!res.headersSent) {
      if (pathname.startsWith('/api/')) {
        return res.status(500).json({ error: 'Internal server error' });
      }
      const store = await readStoreAsync().catch(() => ({ ok: false }));
      return res.html(500, render500Page(store.ok ? store.data.theme : null));
    }
  }
}
