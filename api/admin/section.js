import crypto from 'node:crypto';
import { readStore, writeStore } from '../../lib/store.js';
import { verifySessionCookie, isSameOrigin } from '../../lib/security.js';

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function normalizeMenuTree(items = [], depth = 0) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 25).map((item, i) => ({
    id: String(item?.id || `m-${depth}-${i}-${crypto.randomUUID().slice(0, 6)}`),
    label: String(item?.label || 'Untitled').trim().slice(0, 60),
    href: String(item?.href || '#').trim().slice(0, 240),
    kind: String(item?.kind || 'link'),
    children: depth < 2 ? normalizeMenuTree(item?.children || [], depth + 1) : []
  }));
}

export default function handler(req, res) {
  if (!['PUT', 'POST'].includes(req.method)) {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isSameOrigin(req)) {
    return res.status(403).json({ error: 'Blocked by CSRF origin check.' });
  }
  const session = verifySessionCookie(req);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized. Please sign in again.' });
  }

  const body = req.body || {};
  const section = String(body.section || body.type || '').trim();
  const op = String(body.op || 'save').trim();
  const payload = body.payload ?? body;

  const store = readStore();
  if (!store.ok) return res.status(503).json({ error: store.error });
  const d = store.data;

  d.pages = Array.isArray(d.pages) ? d.pages : [];
  d.categories = Array.isArray(d.categories) ? d.categories : [];
  d.products = Array.isArray(d.products) ? d.products : [];
  d.offerPackages = Array.isArray(d.offerPackages) ? d.offerPackages : [];
  d.invites = Array.isArray(d.invites) ? d.invites : [];
  d.menus = d.menus && typeof d.menus === 'object' ? d.menus : {};
  d.menus.header = normalizeMenuTree(d.menus.header || []);
  d.menus.footer = normalizeMenuTree(d.menus.footer || []);

  let meta = {};

  switch (section) {
    case 'branding': {
      d.branding = {
        ...d.branding,
        siteName: String(payload?.siteName ?? d.branding?.siteName ?? 'MtaaButchery').trim(),
        tagline: String(payload?.tagline ?? d.branding?.tagline ?? '').trim(),
        offer: String(payload?.offer ?? d.branding?.offer ?? '').trim(),
        logoMediaId: payload?.logoMediaId || null,
        faviconMediaId: payload?.faviconMediaId || null
      };
      break;
    }

    case 'schedule': {
      d.schedule = {
        ...(d.schedule || {}),
        timezone: String(payload?.timezone || d.schedule?.timezone || 'Africa/Nairobi').trim(),
        hours: { ...(d.schedule?.hours || {}), ...(payload?.hours || {}) },
        closedTickerMessage: String(payload?.closedTickerMessage ?? d.schedule?.closedTickerMessage ?? ''),
        closedOrderMessage: String(payload?.closedOrderMessage ?? d.schedule?.closedOrderMessage ?? '')
      };
      break;
    }

    case 'menus': {
      if (Array.isArray(payload?.header)) {
        d.menus.header = normalizeMenuTree(payload.header);
      }
      if (Array.isArray(payload?.footer)) {
        d.menus.footer = normalizeMenuTree(payload.footer);
      }
      if (payload?.spotlight && typeof payload.spotlight === 'object') {
        d.menus.spotlight = { ...(d.menus.spotlight || {}), ...payload.spotlight };
      }
      break;
    }

    case 'pages': {
      const page = payload?.page || payload;
      if (op === 'delete') {
        d.pages = d.pages.filter((p) => p.id !== page?.id);
        break;
      }
      const id = String(page?.id || `pg-${crypto.randomUUID().slice(0, 8)}`);
      const idx = d.pages.findIndex((p) => p.id === id);
      const nextPage = {
        id,
        slug: slugify(page?.slug || page?.title || id),
        title: String(page?.title || 'Untitled Page').trim(),
        status: ['draft', 'published', 'archived'].includes(page?.status) ? page.status : 'published',
        archived: Boolean(page?.archived),
        metaTitle: String(page?.metaTitle || '').trim(),
        metaDescription: String(page?.metaDescription || '').trim(),
        noindex: Boolean(page?.noindex),
        sections: Array.isArray(page?.sections) ? page.sections : (idx >= 0 ? d.pages[idx].sections : [])
      };
      if (idx >= 0) d.pages[idx] = nextPage;
      else d.pages.push(nextPage);
      meta = { page: nextPage };
      break;
    }

    case 'page_sections': {
      const pageId = String(payload?.pageId || 'pg-home');
      const page = d.pages.find((p) => p.id === pageId) || d.pages[0];
      if (!page) return res.status(404).json({ error: 'Page not found.' });
      page.sections = Array.isArray(page.sections) ? page.sections : [];

      if (op === 'add') {
        const secType = String(payload?.sec?.type || payload?.type || 'text');
        const newSec = {
          id: `sec-${crypto.randomUUID().slice(0, 8)}`,
          type: secType,
          visible: true,
          eyebrow: String(payload?.sec?.eyebrow || '').trim(),
          heading: String(payload?.sec?.heading || `New ${secType} section`).trim(),
          body: String(payload?.sec?.body || '').trim(),
          ctaLabel: String(payload?.sec?.ctaLabel || 'Order').trim(),
          ctaHref: String(payload?.sec?.ctaHref || '#order').trim(),
          mediaPosition: ['left', 'right', 'top', 'full'].includes(payload?.sec?.mediaPosition) ? payload.sec.mediaPosition : 'right',
          imageMediaId: payload?.sec?.imageMediaId || null,
          alt: String(payload?.sec?.alt || '').trim(),
          bullets: Array.isArray(payload?.sec?.bullets) ? payload.sec.bullets : [],
          items: Array.isArray(payload?.sec?.items) ? payload.sec.items : []
        };
        page.sections.push(newSec);
        meta = { section: newSec };
      } else if (op === 'update') {
        const sec = payload?.sec || payload;
        const i = page.sections.findIndex((s) => s.id === sec?.id);
        if (i === -1) return res.status(404).json({ error: 'Section not found.' });
        page.sections[i] = { ...page.sections[i], ...sec };
        meta = { section: page.sections[i] };
      } else if (op === 'delete') {
        page.sections = page.sections.filter((s) => s.id !== payload?.sectionId);
      } else if (op === 'reorder') {
        const ids = Array.isArray(payload?.order) ? payload.order : [];
        const map = new Map(page.sections.map((s) => [s.id, s]));
        const ordered = ids.map((id) => map.get(id)).filter(Boolean);
        for (const s of page.sections) if (!ids.includes(s.id)) ordered.push(s);
        page.sections = ordered;
      }
      break;
    }

    case 'offer_packages': {
      const pkg = payload?.pkg || payload;
      if (op === 'delete') {
        d.offerPackages = d.offerPackages.filter((p) => p.id !== pkg?.id);
        break;
      }
      const name = String(pkg?.name || '').trim();
      const priceMinor = Number(pkg?.priceMinor ?? 0);
      if (!name || !Number.isFinite(priceMinor) || priceMinor < 0) {
        return res.status(422).json({
          error: 'Validation failed',
          errors: [{ path: 'name', label: 'Package name', message: 'Provide a valid name and price.' }]
        });
      }
      const nextPkg = {
        id: String(pkg?.id || `pkg-${crypto.randomUUID().slice(0, 8)}`),
        eyebrow: String(pkg?.eyebrow || 'OFFER PACKAGE').trim(),
        name,
        description: String(pkg?.description || '').trim(),
        bullets: Array.isArray(pkg?.bullets)
          ? pkg.bullets.map((b) => String(b).trim()).filter(Boolean)
          : String(pkg?.bulletsText || '').split('\n').map((s) => s.trim()).filter(Boolean),
        priceMinor: Math.round(priceMinor),
        currency: String(pkg?.currency || 'KES').trim() || 'KES',
        ctaLabel: 'Order',
        imageMediaId: pkg?.imageMediaId || null,
        alt: String(pkg?.alt || name).trim(),
        active: pkg?.active !== false
      };
      const idx = d.offerPackages.findIndex((p) => p.id === nextPkg.id);
      if (idx >= 0) d.offerPackages[idx] = nextPkg;
      else d.offerPackages.unshift(nextPkg);
      meta = { pkg: nextPkg };
      break;
    }

    case 'footer': {
      const cols = Array.isArray(payload?.columns) ? payload.columns : null;
      d.footerConfig = {
        ...(d.footerConfig || {}),
        columns: cols ? cols.slice(0, 4) : (d.footerConfig?.columns || []),
        newsletterTitle: String(payload?.newsletterTitle ?? d.footerConfig?.newsletterTitle ?? 'NEWSLETTER SIGN-UP'),
        newsletterCopy: String(payload?.newsletterCopy ?? d.footerConfig?.newsletterCopy ?? 'Subscribe for fresh cuts, bundle drops, and counter notes.'),
        newsletterPlaceholder: String(payload?.newsletterPlaceholder ?? d.footerConfig?.newsletterPlaceholder ?? 'Enter your email'),
        copyright: String(payload?.copyright ?? d.footerConfig?.copyright ?? 'Copyright © 2026 MtaaButchery.'),
        rightNote: String(payload?.rightNote ?? d.footerConfig?.rightNote ?? 'Crafted for Nairobi counters'),
        showWatermark: payload?.showWatermark !== false
      };
      break;
    }

    case 'invites': {
      const email = String(payload?.email || '').trim().toLowerCase();
      const role = ['manager', 'editor', 'viewer'].includes(payload?.role) ? payload.role : 'editor';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(422).json({
          error: 'Validation failed',
          errors: [{ path: 'email', label: 'Email', message: 'Enter a valid invitee email address.' }]
        });
      }
      const invite = {
        id: `inv-${crypto.randomUUID().slice(0, 8)}`,
        email,
        role,
        status: 'pending_manual_send',
        createdAt: new Date().toISOString()
      };
      d.invites.unshift(invite);
      const origin = process.env.SITE_URL || 'http://localhost:3000';
      const studioPath = process.env.ADMIN_PATH || '/bone';
      const studioUrl = `${origin.replace(/\/+$/, '')}${studioPath}`;
      const subject = encodeURIComponent(`Invite to ${d.branding?.siteName || 'MtaaButchery'} (${role})`);
      const bodyText = `You have been invited as ${role} for ${d.branding?.siteName || 'MtaaButchery'}.\nDashboard: ${studioUrl}\nNote: No email provider is configured; share credentials out-of-band.`;
      meta = {
        invite,
        emailConfigured: false,
        mailtoHref: `mailto:${email}?subject=${subject}&body=${encodeURIComponent(bodyText)}`,
        copyText: `Invite: ${email} (${role}) -> ${studioUrl} [Email service not configured]`
      };
      break;
    }

    default:
      return res.status(400).json({ error: `Unknown section: ${section}` });
  }

  const saved = writeStore(d);
  if (!saved.ok) return res.status(500).json({ error: saved.error });

  return res.status(200).json({
    ok: true,
    data: saved.data || d,
    ...meta
  });
}
