import fs from 'node:fs';
import path from 'node:path';
import { THEME_PRESETS } from './rules.js';
import { getPool, hasPostgresConfig } from './pg.js';
import { getScheduleStatus, isBusinessClosedNow } from './domain.js';

export { getScheduleStatus, isBusinessClosedNow };

const DATA_FILE = path.join(process.cwd(), 'data.json');
const STORE_MODE = process.env.STORE_MODE === 'file' ? 'file' : 'memory';

export function defaultData() {
  return {
    version: 6,
    updatedAt: new Date().toISOString(),
    theme: {
      ...(THEME_PRESETS.modernCharcoal || THEME_PRESETS.editorialWarm),
      primaryInk: '#0A0A0A'
    },
    draftTheme: null,
    branding: {
      siteName: 'MtaaButchery',
      tagline: 'Craft cuts & counter-ready blends',
      offer: 'Freshly trimmed cuts & seasonings delivered',
      logoMediaId: null,
      faviconMediaId: null
    },
    settings: {
      email: 'orders@mtaabutchery.example',
      whatsapp: '254700000000',
      phone: '+254700000000',
      address: 'Nairobi, Kenya',
      blogEnabled: false,
      portfolioEnabled: true,
      socials: { facebook: '', x: '', instagram: '', linkedin: '', youtube: '', tiktok: '' }
    },
    schedule: {
      timezone: 'Africa/Nairobi',
      hours: {
        mon: { closed: false, open: '08:00', close: '19:00' },
        tue: { closed: false, open: '08:00', close: '19:00' },
        wed: { closed: false, open: '08:00', close: '19:00' },
        thu: { closed: false, open: '08:00', close: '19:00' },
        fri: { closed: false, open: '08:00', close: '20:00' },
        sat: { closed: false, open: '08:00', close: '20:00' },
        sun: { closed: true, open: '09:00', close: '16:00' }
      },
      closedTickerMessage: 'Closed on Sundays — Orders placed today will be queued for our next open day.',
      closedOrderMessage: 'We are currently closed. Your order request is saved and our counter team will confirm on the next open day.'
    },
    menus: {
      header: [
        { id: 'm-home', label: 'Home', href: '/', children: [] },
        { id: 'm-cuts', label: 'Cuts', href: '#categories', children: [] },
        { id: 'm-packages', label: 'Packages', href: '#offer-packages', children: [] },
        { id: 'm-contact', label: 'Contact', href: '#footer', children: [] }
      ],
      footer: [],
      spotlight: {
        title: 'Approved Butcher Cuts',
        pitch: 'Beef cubes, steak, blade & chicken breasts ready for pickup.',
        ctaLabel: 'Order',
        ctaHref: '#categories',
        mediaId: null
      }
    },
    footerConfig: {
      columns: [],
      newsletterTitle: 'NEWSLETTER SIGN-UP',
      newsletterCopy: 'Subscribe for fresh cuts, bundle drops, and counter notes.',
      newsletterPlaceholder: 'Enter your email',
      copyright: 'Copyright © 2026 MtaaButchery.',
      rightNote: 'Crafted for Nairobi counters',
      showWatermark: true
    },
    categories: [
      { id: 'cat-beef', name: 'Beef', slug: 'beef', sortOrder: 0, showInNav: true, archived: false },
      { id: 'cat-chicken', name: 'Chicken', slug: 'chicken', sortOrder: 1, showInNav: true, archived: false },
      { id: 'cat-lamb', name: 'Lamb', slug: 'lamb', sortOrder: 2, showInNav: true, archived: false },
      { id: 'cat-fish', name: 'Fish', slug: 'fish', sortOrder: 3, showInNav: true, archived: false }
    ],
    offerPackages: [],
    users: [{ id: 'usr-owner', email: process.env.ADMIN_EMAIL || 'owner@mtaabutchery.com', role: 'owner', status: 'active' }],
    invites: [],
    pages: [
      {
        id: 'pg-home',
        slug: 'home',
        title: 'Home',
        status: 'published',
        archived: false,
        metaTitle: 'MtaaButchery — Craft Cuts',
        metaDescription: 'Fresh cuts and butcher packages.',
        noindex: false,
        sections: [{ id: 'sec-hero', type: 'hero', visible: true, heading: 'Elevate the meat experience.', body: 'Butcher-selected cuts from approved catalog pricing.', imageMediaId: null, alt: '' }]
      }
    ],
    posts: [],
    redirects: [],
    media: [],
    leads: [],
    products: []
  };
}

let memoryState = defaultData();
let cachedFile = { mtimeMs: -1, size: -1, data: null };

function normalize(parsed) {
  const base = defaultData();
  const out = { ...base, ...(parsed || {}) };
  out.branding = { ...base.branding, ...(parsed?.branding || {}) };
  out.settings = { ...base.settings, ...(parsed?.settings || {}), socials: { ...base.settings.socials, ...(parsed?.settings?.socials || {}) } };
  out.schedule = { ...base.schedule, ...(parsed?.schedule || {}), hours: { ...base.schedule.hours, ...(parsed?.schedule?.hours || {}) } };
  out.menus = { ...base.menus, ...(parsed?.menus || {}), spotlight: { ...base.menus.spotlight, ...(parsed?.menus?.spotlight || {}) } };
  out.menus.header = Array.isArray(out.menus.header) ? out.menus.header : base.menus.header;
  out.menus.footer = Array.isArray(out.menus.footer) ? out.menus.footer : [];
  out.footerConfig = { ...base.footerConfig, ...(parsed?.footerConfig || {}) };
  out.footerConfig.columns = Array.isArray(out.footerConfig.columns) ? out.footerConfig.columns : [];
  out.theme = { ...base.theme, ...(parsed?.theme || {}) };
  for (const key of ['categories', 'offerPackages', 'pages', 'posts', 'redirects', 'media', 'leads', 'products', 'users', 'invites']) {
    out[key] = Array.isArray(parsed?.[key]) ? parsed[key] : [];
  }
  return out;
}

export async function readStorePg() {
  const pool = getPool();
  if (!pool) return { ok: false, error: 'DATABASE_URL is not configured.' };
  const client = await pool.connect();
  try {
    const stateRes = await client.query('SELECT * FROM site_state WHERE id = 1');
    if (!stateRes.rows.length) {
      return { ok: true, data: defaultData() };
    }
    const row = stateRes.rows[0];
    const [cats, prods, pkgs, footerRow, pages, posts, redirects, media, leads, users, invites] = await Promise.all([
      client.query('SELECT * FROM categories ORDER BY sort_order ASC, name ASC'),
      client.query('SELECT * FROM products ORDER BY sort_order ASC, name ASC'),
      client.query('SELECT * FROM offer_packages ORDER BY sort_order ASC, name ASC'),
      client.query('SELECT config_json FROM footer_config WHERE id = 1'),
      client.query('SELECT * FROM pages ORDER BY id ASC'),
      client.query('SELECT * FROM posts ORDER BY publish_at DESC NULLS LAST'),
      client.query('SELECT * FROM redirects ORDER BY from_path ASC'),
      client.query('SELECT * FROM media ORDER BY created_at DESC'),
      client.query('SELECT * FROM leads ORDER BY created_at DESC'),
      client.query('SELECT id, email, role, status FROM users ORDER BY created_at ASC'),
      client.query('SELECT * FROM invites ORDER BY created_at DESC')
    ]);

    const data = normalize({
      version: row.version,
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
      theme: row.theme_json,
      draftTheme: row.draft_theme_json,
      branding: row.branding_json,
      settings: row.settings_json,
      menus: row.menus_json,
      schedule: row.schedule_json,
      footerConfig: footerRow.rows[0]?.config_json || {},
      categories: cats.rows.map((c) => ({
        id: c.id, name: c.name, slug: c.slug, sortOrder: c.sort_order, showInNav: c.show_in_nav, archived: c.archived
      })),
      products: prods.rows.map((p) => ({
        id: p.id, categoryId: p.category_id, name: p.name, description: p.description, unit: p.unit,
        priceMinor: p.price_minor, offerPriceMinor: p.offer_price_minor, onOffer: p.on_offer, currency: p.currency,
        imageIds: p.image_ids_json || [], primaryMediaId: p.primary_media_id, sortOrder: p.sort_order,
        archived: p.archived, sample: p.sample, priceStatus: p.price_status, sourceRef: p.source_ref
      })),
      offerPackages: pkgs.rows.map((o) => ({
        id: o.id, eyebrow: o.eyebrow, name: o.name, description: o.description, bullets: o.bullets_json || [],
        priceMinor: o.price_minor, currency: o.currency, ctaLabel: o.cta_label, imageMediaId: o.image_media_id,
        alt: o.alt, active: o.active, sortOrder: o.sort_order
      })),
      pages: pages.rows.map((pg) => ({
        id: pg.id, slug: pg.slug, title: pg.title, status: pg.status, archived: pg.archived,
        metaTitle: pg.meta_title, metaDescription: pg.meta_description, noindex: pg.noindex, sections: pg.sections_json || []
      })),
      posts: posts.rows.map((pt) => ({
        id: pt.id, slug: pt.slug, title: pt.title, status: pt.status, archived: pt.archived,
        publishAt: pt.publish_at ? new Date(pt.publish_at).toISOString() : null, category: pt.category,
        tags: pt.tags_json || [], author: pt.author, featured: pt.featured, heroMediaId: pt.hero_media_id,
        heroAlt: pt.hero_alt, noindex: pt.noindex, oldSlugs: pt.old_slugs_json || [], blocks: pt.blocks_json || []
      })),
      redirects: redirects.rows.map((r) => ({ from: r.from_path, to: r.to_path, statusCode: r.status_code })),
      media: media.rows.map((m) => ({
        id: m.id, key: m.storage_key, sha256: m.sha256, mimeType: m.mime_type, sizeBytes: m.size_bytes,
        width: m.width, height: m.height, alt: m.alt
      })),
      leads: leads.rows.map((l) => ({
        id: l.id, name: l.name, contact: l.contact, message: l.message, idempotencyKey: l.idempotency_key,
        basket: l.basket_json || [], totalMinor: l.total_minor, status: l.status, notes: l.notes, isRead: l.is_read,
        createdAt: l.created_at ? new Date(l.created_at).toISOString() : null
      })),
      users: users.rows,
      invites: invites.rows.map((i) => ({
        id: i.id, email: i.email, role: i.role, status: i.status, createdAt: i.created_at ? new Date(i.created_at).toISOString() : null
      }))
    });
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: `PostgreSQL read failed: ${err.message}` };
  } finally {
    client.release();
  }
}

export async function writeStorePg(nextData) {
  const pool = getPool();
  if (!pool) return { ok: false, error: 'DATABASE_URL is not configured.' };
  const clean = normalize(nextData);
  clean.updatedAt = new Date().toISOString();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO site_state (id, version, updated_at, theme_json, draft_theme_json, branding_json, settings_json, menus_json, schedule_json)
       VALUES (1, $1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         version = EXCLUDED.version,
         updated_at = EXCLUDED.updated_at,
         theme_json = EXCLUDED.theme_json,
         draft_theme_json = EXCLUDED.draft_theme_json,
         branding_json = EXCLUDED.branding_json,
         settings_json = EXCLUDED.settings_json,
         menus_json = EXCLUDED.menus_json,
         schedule_json = EXCLUDED.schedule_json`,
      [
        clean.version || 6,
        clean.updatedAt,
        JSON.stringify(clean.theme),
        clean.draftTheme ? JSON.stringify(clean.draftTheme) : null,
        JSON.stringify(clean.branding),
        JSON.stringify(clean.settings),
        JSON.stringify(clean.menus),
        JSON.stringify(clean.schedule)
      ]
    );

    await client.query(
      `INSERT INTO footer_config (id, config_json, updated_at)
       VALUES (1, $1::jsonb, $2)
       ON CONFLICT (id) DO UPDATE SET config_json = EXCLUDED.config_json, updated_at = EXCLUDED.updated_at`,
      [JSON.stringify(clean.footerConfig), clean.updatedAt]
    );

    for (const [idx, c] of clean.categories.entries()) {
      await client.query(
        `INSERT INTO categories (id, name, slug, sort_order, show_in_nav, archived)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, slug=EXCLUDED.slug, sort_order=EXCLUDED.sort_order, show_in_nav=EXCLUDED.show_in_nav, archived=EXCLUDED.archived`,
        [c.id, c.name, c.slug, c.sortOrder ?? idx, c.showInNav !== false, Boolean(c.archived)]
      );
    }

    for (const [idx, p] of clean.products.entries()) {
      const catId = p.categoryId || clean.categories[0]?.id || 'cat-beef';
      await client.query(
        `INSERT INTO products (id, category_id, name, description, unit, price_minor, offer_price_minor, on_offer, currency, image_ids_json, primary_media_id, sort_order, archived, sample, price_status, source_ref)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16)
         ON CONFLICT (id) DO UPDATE SET
           category_id=EXCLUDED.category_id, name=EXCLUDED.name, description=EXCLUDED.description, unit=EXCLUDED.unit,
           price_minor=EXCLUDED.price_minor, offer_price_minor=EXCLUDED.offer_price_minor, on_offer=EXCLUDED.on_offer,
           currency=EXCLUDED.currency, image_ids_json=EXCLUDED.image_ids_json, primary_media_id=EXCLUDED.primary_media_id,
           sort_order=EXCLUDED.sort_order, archived=EXCLUDED.archived, sample=EXCLUDED.sample,
           price_status=EXCLUDED.price_status, source_ref=EXCLUDED.source_ref`,
        [
          p.id, catId, p.name, p.description || '', p.unit || 'per kg', Math.max(0, Number(p.priceMinor || 0)),
          p.offerPriceMinor ?? null, Boolean(p.onOffer), p.currency || 'KES', JSON.stringify(p.imageIds || []),
          p.primaryMediaId || null, p.sortOrder ?? idx, Boolean(p.archived), Boolean(p.sample),
          p.priceStatus || 'approved', p.sourceRef || 'savory.ke'
        ]
      );
    }

    for (const [idx, o] of clean.offerPackages.entries()) {
      await client.query(
        `INSERT INTO offer_packages (id, eyebrow, name, description, bullets_json, price_minor, currency, cta_label, image_media_id, alt, active, sort_order, updated_at)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (id) DO UPDATE SET
           eyebrow=EXCLUDED.eyebrow, name=EXCLUDED.name, description=EXCLUDED.description, bullets_json=EXCLUDED.bullets_json,
           price_minor=EXCLUDED.price_minor, currency=EXCLUDED.currency, cta_label=EXCLUDED.cta_label,
           image_media_id=EXCLUDED.image_media_id, alt=EXCLUDED.alt, active=EXCLUDED.active, sort_order=EXCLUDED.sort_order, updated_at=EXCLUDED.updated_at`,
        [
          o.id, o.eyebrow || 'OFFER PACKAGE', o.name, o.description || '', JSON.stringify(o.bullets || []),
          Math.max(0, Number(o.priceMinor || 0)), o.currency || 'KES', 'Order', o.imageMediaId || null,
          o.alt || o.name, o.active !== false, o.sortOrder ?? idx, clean.updatedAt
        ]
      );
    }

    for (const pg of clean.pages) {
      await client.query(
        `INSERT INTO pages (id, slug, title, status, archived, meta_title, meta_description, noindex, sections_json, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)
         ON CONFLICT (id) DO UPDATE SET
           slug=EXCLUDED.slug, title=EXCLUDED.title, status=EXCLUDED.status, archived=EXCLUDED.archived,
           meta_title=EXCLUDED.meta_title, meta_description=EXCLUDED.meta_description, noindex=EXCLUDED.noindex,
           sections_json=EXCLUDED.sections_json, updated_at=EXCLUDED.updated_at`,
        [pg.id, pg.slug, pg.title, pg.status || 'published', Boolean(pg.archived), pg.metaTitle || '', pg.metaDescription || '', Boolean(pg.noindex), JSON.stringify(pg.sections || []), clean.updatedAt]
      );
    }

    for (const l of clean.leads) {
      await client.query(
        `INSERT INTO leads (id, name, contact, message, idempotency_key, basket_json, total_minor, status, notes, is_read)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10)
         ON CONFLICT (idempotency_key) DO UPDATE SET
           status=EXCLUDED.status, notes=EXCLUDED.notes, is_read=EXCLUDED.is_read`,
        [l.id, l.name, l.contact, l.message, l.idempotencyKey || l.id, JSON.stringify(l.basket || []), Number(l.totalMinor || 0), l.status || 'pending', l.notes || '', Boolean(l.isRead)]
      );
    }

    for (const inv of clean.invites) {
      await client.query(
        `INSERT INTO invites (id, email, role, status)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (id) DO NOTHING`,
        [inv.id, inv.email, inv.role || 'editor', inv.status || 'pending_manual_send']
      );
    }

    await client.query('COMMIT');
    return { ok: true, data: clean };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return { ok: false, error: `PostgreSQL write failed: ${err.message}` };
  } finally {
    client.release();
  }
}

export function readStore() {
  if (hasPostgresConfig()) {
    return { ok: false, error: 'Use async readStorePg() when DATABASE_URL is configured.' };
  }
  if (STORE_MODE === 'memory') return { ok: true, data: normalize(structuredClone(memoryState)) };
  try {
    if (!fs.existsSync(DATA_FILE)) return { ok: true, data: defaultData() };
    const stat = fs.statSync(DATA_FILE);
    if (cachedFile.data && cachedFile.mtimeMs === stat.mtimeMs && cachedFile.size === stat.size) {
      return { ok: true, data: cachedFile.data };
    }
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    const normalized = normalize(parsed);
    cachedFile = { mtimeMs: stat.mtimeMs, size: stat.size, data: normalized };
    return { ok: true, data: normalized };
  } catch (err) {
    return { ok: false, error: `Corrupt or unreadable data file: ${err.message}` };
  }
}

export function writeStore(nextData) {
  if (hasPostgresConfig()) {
    return { ok: false, error: 'Use async writeStorePg() when DATABASE_URL is configured.' };
  }
  const clean = normalize(nextData);
  clean.updatedAt = new Date().toISOString();
  if (STORE_MODE === 'memory') {
    memoryState = structuredClone(clean);
    return { ok: true, data: clean };
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(clean, null, 2), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
    const stat = fs.statSync(DATA_FILE);
    cachedFile = { mtimeMs: stat.mtimeMs, size: stat.size, data: clean };
    return { ok: true, data: clean };
  } catch (err) {
    return { ok: false, error: `Atomic write failed: ${err.message}` };
  }
}
