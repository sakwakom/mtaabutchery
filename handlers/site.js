import { readStoreAsync, getScheduleStatus } from '../lib/store.js';
import {
  isPostPublic,
  isCategoryVisible,
  isOfferActiveNow,
  groupProductVariants,
  nonNilArray
} from '../lib/domain.js';
import { THEME_PRESETS, APPROVED_FONTS, FREE_DELIVERY_THRESHOLD_MINOR, STANDARD_DELIVERY_FEE_MINOR } from '../lib/rules.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });
  const d = store.data;
  const nowMs = Date.now();

  const commerceEnabled = d.settings?.commerceEnabled !== false;
  const blogEnabled = Boolean(d.settings?.blogEnabled);

  const rawProducts = nonNilArray(d.products)
    .filter((p) => p && !p.archived)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((p) => (commerceEnabled ? p : { ...p, priceMinor: null, offerPriceMinor: null, onOffer: false }));

  // Rule #3: Automatically drop promo-only categories when zero active in-date items exist
  const categories = nonNilArray(d.categories)
    .filter((c) => isCategoryVisible(c, rawProducts, nowMs))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const visibleCatIds = new Set(categories.map((c) => c.id));

  const products = rawProducts.filter((p) => !p.categoryId || visibleCatIds.has(p.categoryId));
  const groupedProducts = groupProductVariants(products);

  const offerPackages = commerceEnabled
    ? nonNilArray(d.offerPackages)
        .filter((p) => isOfferActiveNow(p, nowMs))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    : [];

  const offers = commerceEnabled
    ? nonNilArray(d.offers).filter((o) => isOfferActiveNow(o, nowMs))
    : [];

  const productOffers = commerceEnabled
    ? products.filter((p) => Boolean(p.onOffer) && Number.isInteger(p.offerPriceMinor) && p.offerPriceMinor >= 0)
    : [];

  const posts = blogEnabled
    ? nonNilArray(d.posts).filter((p) => isPostPublic(p, nowMs))
    : [];

  const pages = nonNilArray(d.pages).filter((p) => !p.archived && p.status === 'published');
  const headerMenu = nonNilArray(d.menus?.header).filter((m) => blogEnabled || !String(m.href || '').startsWith('/blog'));
  const footerMenu = nonNilArray(d.menus?.footer).filter((m) => blogEnabled || !String(m.href || '').startsWith('/blog'));
  const branches = nonNilArray(d.branches).filter((b) => b.active !== false);
  const holidays = nonNilArray(d.holidays);
  const schedStatus = getScheduleStatus(d.schedule, new Date(nowMs), holidays);

  const closedTickerMessage = schedStatus.isHolidayClosed && schedStatus.holiday?.closedMessage
    ? schedStatus.holiday.closedMessage
    : d.schedule?.closedTickerMessage;

  res.setHeader('Cache-Control', 'no-cache');
  return res.status(200).json({
    branding: d.branding,
    siteWording: d.siteWording || {},
    settings: d.settings,
    commerce: {
      enabled: commerceEnabled,
      currency: 'KES',
      freeDeliveryThresholdMinor: FREE_DELIVERY_THRESHOLD_MINOR,
      deliveryFeeMinor: STANDARD_DELIVERY_FEE_MINOR
    },
    schedule: { ...d.schedule, ...schedStatus, closedTickerMessage },
    holidays,
    branches,
    menus: { ...(d.menus || {}), header: headerMenu, footer: footerMenu },
    footerConfig: d.footerConfig || null,
    theme: d.theme,
    pages,
    categories,
    products,
    groupedProducts,
    offerPackages,
    offers: productOffers,
    datedOffers: offers,
    media: nonNilArray(d.media),
    posts,
    presets: Object.values(THEME_PRESETS),
    fonts: APPROVED_FONTS
  });
}
