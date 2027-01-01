import { readStoreAsync } from '../../lib/store.js';
import { verifySessionCookie } from '../../lib/security.js';
import { renderCmsPageHtml, renderBlogPostHtml, render404Page } from '../../lib/render.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const session = verifySessionCookie(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized. Please sign in again.' });

  const id = String(req.query?.id || '').trim();
  if (!id) return res.status(400).json({ error: 'Missing preview id.' });

  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });
  const d = store.data;
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');

  const sendHtml = (code, html) => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(html);
  };

  const page = (d.pages || []).find((p) => p.id === id);
  if (page) {
    return sendHtml(200, renderCmsPageHtml(page, d, '', true));
  }
  const post = (d.posts || []).find((p) => p.id === id);
  if (post) {
    return sendHtml(200, renderBlogPostHtml(post, d.posts || [], d, '', true));
  }
  return sendHtml(404, render404Page(d.theme, d.branding?.siteName || 'MtaaButchery', Boolean(d.settings?.blogEnabled)));
}
