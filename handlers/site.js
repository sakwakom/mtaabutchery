import { readStoreAsync, getScheduleStatus } from '../lib/store.js';
import { isPostPublic } from '../lib/domain.js';
import { THEME_PRESETS, APPROVED_FONTS, FREE_DELIVERY_THRESHOLD_MINOR, STANDARD_DELIVERY_FEE_MINOR } from '../lib/rules.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });
  const d = store.data;

  const commerceEnabled = d.settings?.commerceEnabled !== false;
  const blogEnabled = Boolean(d.settings?.blogEnabled);

  const categories = [...(d.categories || [])]
    .filter((c) => !c.archived)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const products = [...(d.products || [])]
    .filter((p) => !p.archived)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((p) => (commerceEnabled ? p : { ...p, priceMinor: null, offerPriceMinor: null, onOffer: false }));

  const offerPackages = commerceEnabled
    ? [...(d.offerPackages || [])]
        .filter((p) => p.active !== false)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    : [];

  const offers = commerceEnabled
    ? products.filter((p) => Boolean(p.onOffer) && Number.isInteger(p.offerPriceMinor) && p.offerPriceMinor >= 0)
    : [];

  const posts = blogEnabled
    ? (d.posts || []).filter((p) => isPostPublic(p))
    : [];

  const pages = (d.pages || []).filter((p) => !p.archived && p.status === 'published');
  const headerMenu = (d.menus?.header || []).filter((m) => blogEnabled || !String(m.href || '').startsWith('/blog'));
  const footerMenu = (d.menus?.footer || []).filter((m) => blogEnabled || !String(m.href || '').startsWith('/blog'));
  const schedStatus = getScheduleStatus(d.schedule);

  return res.status(200).json({
    branding: d.branding,
    settings: d.settings,
    commerce: {
      enabled: commerceEnabled,
      currency: 'KES',
      freeDeliveryThresholdMinor: FREE_DELIVERY_THRESHOLD_MINOR,
      deliveryFeeMinor: STANDARD_DELIVERY_FEE_MINOR
    },
    schedule: { ...d.schedule, ...schedStatus },
    menus: { ...(d.menus || {}), header: headerMenu, footer: footerMenu },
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
