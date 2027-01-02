import { readStoreAsync, getStorageMode, hasPostgresConfig, computeOverviewAnalytics } from '../../lib/store.js';
import { verifySessionCookie, allowed } from '../../lib/security.js';
import { nonNilArray } from '../../lib/domain.js';
import { THEME_PRESETS, APPROVED_FONTS, RULE_TABLE, buildOrderLinks } from '../../lib/rules.js';
import { findMediaUsage } from '../../lib/media.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const session = verifySessionCookie(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized. Please sign in again.' });
  const role = session.role || 'owner';
  if (!allowed(role, 'content:read')) return res.status(403).json({ error: 'Forbidden for this role.' });

  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });

  const d = store.data;
  const safeData = { ...d };
  delete safeData.adminAuth;

  safeData.media = nonNilArray(d.media).map((m) => {
    const usedIn = findMediaUsage(d, m.id);
    return { ...m, inUse: usedIn.length > 0, usedIn };
  });

  safeData.leads = nonNilArray(d.leads).map((l) => {
    const links = buildOrderLinks(l, d.settings, d.branding?.siteName || 'MtaaButchery');
    return { ...l, ...links };
  });

  const analytics = computeOverviewAnalytics(safeData);

  const counts = {
    unreadLeads: safeData.leads.filter((l) => !l.read && !l.isRead).length,
    totalLeads: safeData.leads.length,
    categories: nonNilArray(d.categories).filter((c) => !c.archived).length,
    products: nonNilArray(d.products).filter((p) => !p.archived).length,
    offerPackages: nonNilArray(d.offerPackages).length,
    offers: nonNilArray(d.offers).length,
    branches: nonNilArray(d.branches).length,
    holidays: nonNilArray(d.holidays).length,
    pages: nonNilArray(d.pages).filter((pg) => !pg.archived).length,
    posts: nonNilArray(d.posts).filter((pt) => !pt.archived).length,
    media: nonNilArray(d.media).length,
    newsletter: nonNilArray(d.newsletter).length
  };

  return res.status(200).json({
    data: safeData,
    analytics,
    profile: { email: session.email, role },
    counts,
    flags: {
      blogEnabled: Boolean(d.settings?.blogEnabled),
      commerceEnabled: d.settings?.commerceEnabled !== false,
      portfolioEnabled: d.settings?.portfolioEnabled !== false
    },
    storage: {
      mode: getStorageMode(),
      pgConfigured: hasPostgresConfig()
    },
    rules: {
      presets: Object.values(THEME_PRESETS),
      fonts: APPROVED_FONTS,
      fields: RULE_TABLE
    }
  });
}
