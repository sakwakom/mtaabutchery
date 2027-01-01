import { readStoreAsync, getStorageMode, hasPostgresConfig } from '../../lib/store.js';
import { verifySessionCookie } from '../../lib/security.js';
import { THEME_PRESETS, APPROVED_FONTS, RULE_TABLE, buildOrderLinks } from '../../lib/rules.js';
import { findMediaUsage } from '../../lib/media.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const session = verifySessionCookie(req);
  if (!session) return res.status(401).json({ error: 'Unauthorized. Please sign in again.' });

  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });

  const d = store.data;
  const safeData = { ...d };
  delete safeData.adminAuth;

  safeData.media = (d.media || []).map((m) => {
    const usedIn = findMediaUsage(d, m.id);
    return { ...m, inUse: usedIn.length > 0, usedIn };
  });

  safeData.leads = (d.leads || []).map((l) => {
    const links = buildOrderLinks(l, d.settings, d.branding?.siteName || 'MtaaButchery');
    return { ...l, ...links };
  });

  const counts = {
    unreadLeads: safeData.leads.filter((l) => !l.read && !l.isRead).length,
    totalLeads: safeData.leads.length,
    categories: (d.categories || []).filter((c) => !c.archived).length,
    products: (d.products || []).filter((p) => !p.archived).length,
    offerPackages: (d.offerPackages || []).length,
    pages: (d.pages || []).filter((pg) => !pg.archived).length,
    posts: (d.posts || []).filter((pt) => !pt.archived).length,
    media: (d.media || []).length,
    newsletter: (d.newsletter || []).length
  };

  return res.status(200).json({
    data: safeData,
    profile: { email: session.email, role: session.role || 'owner' },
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
