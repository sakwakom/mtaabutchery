import { readStoreAsync } from '../lib/store.js';
import { escapeHtml, isPostPublic } from '../lib/domain.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).send('Method not allowed');
  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).send('Service unavailable');
  const d = store.data;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const siteUrl = (process.env.SITE_URL || `${proto}://${host}`).replace(/\/+$/, '');

  const urls = [{ loc: `${siteUrl}/`, changefreq: 'weekly', priority: '1.0' }];

  for (const p of d.pages || []) {
    if (!p.archived && p.status === 'published' && !p.noindex && p.slug && p.slug !== 'home') {
      urls.push({ loc: `${siteUrl}/p/${encodeURIComponent(p.slug)}`, changefreq: 'monthly', priority: '0.8' });
    }
  }
  for (const prod of d.products || []) {
    if (!prod.archived && prod.slug) {
      urls.push({ loc: `${siteUrl}/products/${encodeURIComponent(prod.slug)}`, changefreq: 'weekly', priority: '0.7' });
    }
  }
  if (d.settings?.blogEnabled) {
    urls.push({ loc: `${siteUrl}/blog`, changefreq: 'weekly', priority: '0.8' });
    for (const post of d.posts || []) {
      if (isPostPublic(post) && !post.noindex && post.slug) {
        urls.push({ loc: `${siteUrl}/blog/${encodeURIComponent(post.slug)}`, changefreq: 'monthly', priority: '0.7' });
      }
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeHtml(u.loc)}</loc>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n')}\n</urlset>\n`;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.end(xml);
}
