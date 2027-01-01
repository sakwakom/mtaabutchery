import { readStore, getScheduleStatus } from '../lib/store.js';
import { THEME_PRESETS, APPROVED_FONTS } from '../lib/rules.js';

export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const store = readStore();
  if (!store.ok) return res.status(503).json({ error: store.error });
  const d = store.data;

  const categories = [...(d.categories || [])].filter((c) => !c.archived).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const products = [...(d.products || [])].filter((p) => !p.archived).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const offerPackages = [...(d.offerPackages || [])].filter((p) => p.active !== false);
  const offers = products.filter((p) => Boolean(p.onOffer) && Number.isInteger(p.offerPriceMinor) && p.offerPriceMinor >= 0);
  const blogEnabled = Boolean(d.settings?.blogEnabled);
  const posts = blogEnabled
    ? (d.posts || []).filter((p) => !p.archived && p.status === 'published' && Date.parse(p.publishAt || 0) <= Date.now())
    : [];
  const pages = (d.pages || []).filter((p) => !p.archived && p.status === 'published');
  const headerMenu = (d.menus?.header || []).filter((m) => blogEnabled || m.href !== '/blog');
  const schedStatus = getScheduleStatus(d.schedule);

  return res.status(200).json({
    branding: d.branding,
    settings: d.settings,
    schedule: { ...d.schedule, ...schedStatus },
    menus: { ...(d.menus || {}), header: headerMenu },
    footerConfig: d.footerConfig || null,
    theme: d.theme,
    pages,
    categories,
    products,
    offerPackages,
    offers,
    media: d.media || [],
    posts,
    presets: Object.values(THEME_PRESETS),
    fonts: APPROVED_FONTS
  });
}
