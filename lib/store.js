import fs from 'node:fs';
import path from 'node:path';
import { THEME_PRESETS } from './rules.js';
import { getPool, hasPostgresConfig } from './pg.js';
import { getScheduleStatus, isBusinessClosedNow } from './domain.js';

export { getScheduleStatus, isBusinessClosedNow, hasPostgresConfig };

const DATA_FILE = path.join(process.cwd(), 'data.json');
const STORE_MODE = process.env.STORE_MODE === 'file' ? 'file' : 'memory';

export function defaultData() {
  return {
    version: 7,
    updatedAt: new Date().toISOString(),
    theme: { ...THEME_PRESETS.editorialWarm },
    draftTheme: null,
    adminAuth: null,
    branding: {
      siteName: 'MtaaButchery',
      tagline: 'Craft Kenyan Cuts',
      offer: 'Pasture-raised Laikipia beef, dry-aged steaks, prime nyama choma cuts, heritage lamb & mbuzi, and small-batch Kenyan spice blends — cut to order and delivered chilled across Nairobi.',
      logoMediaId: null,
      faviconMediaId: null
    },
    settings: {
      email: 'orders@mtaabutchery.example',
      whatsapp: '254700000000',
      phone: '+254 700 000 000',
      address: 'Nairobi, Kenya',
      blogEnabled: false,
      commerceEnabled: true,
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
      closedTickerMessage: 'Closed right now — Orders placed today are saved and queued for our next open day.',
      closedOrderMessage: 'We are currently closed. Your order request is saved and our counter team will confirm on the next open day.'
    },
    menus: {
      header: [
        { id: 'm-calc', label: 'DIY Calculator', href: '#calculator', children: [] },
        { id: 'm-cuts', label: 'Cuts & Bundles', href: '#bundle', children: [] },
        { id: 'm-spices', label: 'Spices & Rubs', href: '#seasonings', children: [] },
        { id: 'm-about', label: 'About', href: '#promises', children: [] }
      ],
      footer: [
        { id: 'f-cuts', label: 'Fresh Cuts', href: '#categories', children: [] },
        { id: 'f-spices', label: 'Spice Blends', href: '#seasonings', children: [] },
        { id: 'f-box', label: 'Weekend Boxes', href: '#bundle', children: [] },
        { id: 'f-calc', label: 'DIY Calculator', href: '#calculator', children: [] }
      ],
      spotlight: {
        title: '21-Day Dry-Aged Tomahawk',
        pitch: 'Pasture-raised Laikipia beef, bone-in for deep charcoal flavour.',
        ctaLabel: 'Explore Featured Cut',
        ctaHref: '#featured',
        mediaId: null
      }
    },
    footerConfig: {
      columns: [
        {
          title: 'Shop',
          links: [
            { label: 'Fresh Cuts', href: '#categories' },
            { label: 'Spice Blends', href: '#seasonings' },
            { label: 'Weekend Boxes', href: '#bundle' },
            { label: 'DIY Calculator', href: '#calculator' }
          ]
        },
        {
          title: 'Counter',
          links: [
            { label: 'Working Hours', href: '#hours' },
            { label: 'Mtaa Rewards', href: '#rewards' },
            { label: 'Our Standards', href: '#promises' }
          ]
        }
      ],
      newsletterTitle: "Butcher's Dispatch",
      newsletterCopy: 'Weekly dry-aged drop alerts and nyama choma tips straight from our counter.',
      newsletterPlaceholder: 'you@example.com',
      copyright: '© 2026 MtaaButchery. All rights reserved.',
      rightNote: 'Sample catalog prices shown pending live confirmation.',
      showWatermark: false
    },
    categories: [
      { id: 'cat-beef', name: 'Beef', slug: 'beef', tagline: 'Dry-aged steaks & choma ribs', sortOrder: 0, showInNav: true, archived: false, imageMediaId: null },
      { id: 'cat-chicken', name: 'Chicken', slug: 'chicken', tagline: 'Free-range fillets, wings & whole birds', sortOrder: 1, showInNav: true, archived: false, imageMediaId: null },
      { id: 'cat-lamb', name: 'Lamb & Mbuzi', slug: 'lamb', tagline: 'Highland racks & nyama choma cuts', sortOrder: 2, showInNav: true, archived: false, imageMediaId: null },
      { id: 'cat-fish', name: 'Fish', slug: 'fish', tagline: 'Fresh lake & coastal fillets', sortOrder: 3, showInNav: true, archived: false, imageMediaId: null },
      { id: 'cat-spices', name: 'Spices & Rubs', slug: 'spices', tagline: 'Small-batch Kenyan shaker blends', sortOrder: 4, showInNav: true, archived: false, imageMediaId: null }
    ],
    products: [
      {
        id: 'tomahawk-reserve',
        categoryId: 'cat-beef',
        name: '21-Day Dry-Aged Tomahawk',
        description: '1.2kg bone-in Laikipia ribeye steak aged 21 days for deep nutty flavour and charcoal sear.',
        unit: 'per 1.2kg cut',
        tag: 'Reserve',
        priceMinor: 485000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 0,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'beef-brisket',
        categoryId: 'cat-beef',
        name: 'Whole Packer Brisket',
        description: 'Well-marbled beef brisket flat & point ideal for 12-hour low smoke or slow braise.',
        unit: 'per kg',
        tag: 'Smoker Cut',
        priceMinor: 320000,
        offerPriceMinor: 285000,
        onOffer: true,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 1,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'beef-boerewors',
        categoryId: 'cat-beef',
        name: 'Heritage Boerewors Coil',
        description: 'Coarse-ground beef and roasted coriander coil stuffed fresh in natural casings.',
        unit: 'per kg',
        tag: 'House-Made',
        priceMinor: 125000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 2,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'beef-burgers',
        categoryId: 'cat-beef',
        name: 'Wagyu-Style Smash Patties',
        description: 'Four 180g chuck-and-brisket patties ground fresh every morning (80/20 blend).',
        unit: 'pack of 4',
        tag: '80/20 Blend',
        priceMinor: 140000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 3,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'lamb-mbuzi-ribs',
        categoryId: 'cat-lamb',
        name: 'Mbuzi Choma Ribs',
        description: 'Tender pasture-raised goat ribs, butcher-trimmed for slow charcoal roasting.',
        unit: 'per kg',
        tag: 'Best Seller',
        priceMinor: 185000,
        offerPriceMinor: 165000,
        onOffer: true,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 4,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'lamb-rack',
        categoryId: 'cat-lamb',
        name: 'Rack of Highland Lamb',
        description: 'Frenched 8-bone rack ready for rosemary, garlic, and cracked pepper crusting.',
        unit: 'per rack',
        tag: 'Premium',
        priceMinor: 265000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 5,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'chicken-breasts',
        categoryId: 'cat-chicken',
        name: 'Free-Range Chicken Breasts',
        description: 'Skinless boneless pasture-raised chicken breasts, vacuum-sealed for the grill.',
        unit: 'per kg',
        tag: 'Lean Cut',
        priceMinor: 98000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 6,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'chicken-wings',
        categoryId: 'cat-chicken',
        name: 'Whole Smoked-Ready Wings',
        description: 'Jumbo three-joint chicken wings trimmed clean for crisp charcoal grilling.',
        unit: 'per kg',
        tag: 'Grill Favourite',
        priceMinor: 78000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 7,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'fish-tilapia-fillet',
        categoryId: 'cat-fish',
        name: 'Fresh Tilapia Fillets',
        description: 'Boneless chilled lake tilapia fillets prepared on ice for clean pan searing.',
        unit: 'per kg',
        tag: 'Chilled Catch',
        priceMinor: 115000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 8,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'rub-choma',
        categoryId: 'cat-spices',
        name: 'Nyama Choma Rub',
        description: 'Cracked coriander, roasted garlic, sea salt and warm bird’s eye chilli.',
        unit: '180g shaker',
        tag: '4.9 Rating',
        priceMinor: 65000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 9,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'rub-spgb',
        categoryId: 'cat-spices',
        name: 'Classic SPG&B',
        description: 'Balanced sea salt, coarse black pepper, roasted garlic and butter notes for steaks.',
        unit: '180g shaker',
        tag: '4.8 Rating',
        priceMinor: 55000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 10,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'rub-rift',
        categoryId: 'cat-spices',
        name: 'Bold Rift Valley Pepper',
        description: 'Coarse highland black peppercorn blend engineered for deep brisket bark.',
        unit: '180g shaker',
        tag: '4.9 Rating',
        priceMinor: 70000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 11,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      },
      {
        id: 'rub-smoke',
        categoryId: 'cat-spices',
        name: 'Smokehouse Black',
        description: 'Activated charcoal, smoked paprika and dark roasted coffee dust.',
        unit: '180g shaker',
        tag: '5.0 Rating',
        priceMinor: 75000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 12,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'sample-seed'
      }
    ],
    offerPackages: [
      {
        id: 'pkg-weekend-choma',
        eyebrow: "Butcher's Reserve Flagship",
        name: 'The 21-Day Dry-Aged Tomahawk & Choma Board',
        description: 'A show-stopping 1.2kg bone-in ribeye steak carved from grass-fed highland cattle, paired with our solid acacia 32" Mtaa Carving Board with deep juice channels.',
        bullets: [
          'Rich, nutty marbling developed over 21 days in our climate-controlled locker.',
          'Hand-trimmed to 2 inches thick — ideal for reverse-sear or open charcoal.',
          'Delivered chilled at 0–4°C with complimentary Nyama Choma seasoning sample.'
        ],
        priceMinor: 485000,
        currency: 'KES',
        ctaLabel: 'Order',
        imageMediaId: null,
        alt: '21-Day Dry-Aged Tomahawk and Acacia Carving Board',
        active: true,
        sortOrder: 0,
        sample: true
      }
    ],
    users: [{ id: 'usr-owner', email: process.env.ADMIN_EMAIL || 'owner@mtaabutchery.example', role: 'owner', status: 'active' }],
    invites: [],
    pages: [
      {
        id: 'pg-home',
        slug: 'home',
        title: 'Home',
        status: 'published',
        archived: false,
        metaTitle: 'MtaaButchery — Craft Kenyan Butchery & Spice Shop',
        metaDescription: 'Grass-fed Kenyan beef, dry-aged steaks, nyama choma cuts, heritage lamb & mbuzi, and signature spice blends.',
        noindex: false,
        sections: [
          {
            id: 'sec-hero',
            type: 'hero',
            visible: true,
            eyebrow: 'Grass-Fed Kenyan Heritage Butchery',
            heading: 'Elevate Your Meat Experience.',
            body: 'Pasture-raised Laikipia beef, dry-aged steaks, prime nyama choma cuts, heritage lamb & mbuzi, and small-batch Kenyan spice blends — cut to order and delivered chilled across Nairobi.',
            ctaLabel: 'Shop Fresh Cuts',
            ctaHref: '#categories',
            mediaPosition: 'right',
            imageMediaId: null,
            alt: ''
          }
        ]
      }
    ],
    posts: [
      {
        id: 'post-trimming-sear',
        slug: 'trimming-for-sear',
        title: 'How to Dry-Pat & Sear Counter Steaks',
        status: 'published',
        archived: false,
        publishAt: '2026-01-01T00:00:00.000Z',
        excerpt: 'Pat steaks bone dry, salt 45 minutes ahead, and let your charcoal settle into glowing white embers.',
        category: 'Guides',
        tags: ['steak', 'sear', 'choma'],
        author: 'Mtaa Counter',
        featured: true,
        heroMediaId: null,
        heroAlt: '',
        noindex: false,
        sample: true,
        oldSlugs: [],
        blocks: [
          { id: 'b-1', type: 'paragraph', text: 'Moisture is the enemy of a good crust. Always pat your steak dry and read **our counter notes** before firing the jiko.' },
          { id: 'b-2', type: 'heading', level: 2, text: 'Timing your salt' },
          { id: 'b-3', type: 'paragraph', text: 'Salt draws moisture up in the first ten minutes, then reabsorbs into the fibres. Season **45 minutes prior** for a deep, even sear.' }
        ]
      }
    ],
    redirects: [],
    media: [],
    leads: [],
    newsletter: []
  };
}

let memoryState = defaultData();
let cachedFile = { mtimeMs: -1, size: -1, data: null };

export function normalize(parsed) {
  const base = defaultData();
  const src = parsed && typeof parsed === 'object' ? parsed : {};
  const out = { ...base, ...src };
  out.branding = { ...base.branding, ...(src.branding || {}) };
  out.settings = {
    ...base.settings,
    ...(src.settings || {}),
    blogEnabled: Boolean(src.settings?.blogEnabled),
    commerceEnabled: src.settings?.commerceEnabled !== false,
    portfolioEnabled: src.settings?.portfolioEnabled !== false,
    socials: { ...base.settings.socials, ...(src.settings?.socials || {}) }
  };
  out.schedule = {
    ...base.schedule,
    ...(src.schedule || {}),
    hours: { ...base.schedule.hours, ...(src.schedule?.hours || {}) }
  };
  out.menus = {
    ...base.menus,
    ...(src.menus || {}),
    spotlight: { ...base.menus.spotlight, ...(src.menus?.spotlight || {}) }
  };
  out.menus.header = Array.isArray(out.menus.header) ? out.menus.header : base.menus.header;
  out.menus.footer = Array.isArray(out.menus.footer) ? out.menus.footer : [];
  out.footerConfig = { ...base.footerConfig, ...(src.footerConfig || {}) };
  out.footerConfig.columns = Array.isArray(out.footerConfig.columns) ? out.footerConfig.columns : base.footerConfig.columns;
  out.theme = { ...base.theme, ...(src.theme || {}) };
  if (!out.theme.primaryInk) out.theme.primaryInk = '#FFFFFF';
  out.adminAuth = src.adminAuth && typeof src.adminAuth === 'object' ? src.adminAuth : null;
  for (const key of ['categories', 'offerPackages', 'pages', 'posts', 'redirects', 'media', 'leads', 'products', 'users', 'invites', 'newsletter', 'activityLog', 'sectionTemplates']) {
    out[key] = Array.isArray(src[key]) ? src[key] : [];
  }
  out.pages = out.pages.map((pg) => ({
    ...pg,
    sections: Array.isArray(pg?.sections) ? pg.sections : []
  }));
  out.posts = out.posts.map((pt) => ({
    ...pt,
    tags: Array.isArray(pt?.tags) ? pt.tags : [],
    oldSlugs: Array.isArray(pt?.oldSlugs) ? pt.oldSlugs : [],
    blocks: Array.isArray(pt?.blocks) ? pt.blocks : []
  }));
  out.products = out.products.map((p) => ({
    ...p,
    slug: String(p?.slug || p?.id || 'cut').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'cut',
    specs: Array.isArray(p?.specs) ? p.specs : [],
    documents: Array.isArray(p?.documents) ? p.documents : [],
    imageIds: Array.isArray(p?.imageIds) ? p.imageIds : []
  }));
  out.offerPackages = out.offerPackages.map((o) => ({
    ...o,
    bullets: Array.isArray(o?.bullets) ? o.bullets : []
  }));
  out.leads = out.leads.map((l) => ({
    ...l,
    basket: Array.isArray(l?.basket) ? l.basket : [],
    read: Boolean(l?.read ?? l?.isRead)
  }));
  return out;
}

export function recordActivity(data, actorEmail, action, target = '') {
  if (!data || typeof data !== 'object') return;
  data.activityLog = Array.isArray(data.activityLog) ? data.activityLog : [];
  data.activityLog.unshift({
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    actorEmail: String(actorEmail || 'system'),
    action: String(action || 'update'),
    target: String(target || '').slice(0, 140),
    createdAt: new Date().toISOString()
  });
  if (data.activityLog.length > 100) data.activityLog.length = 100;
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
    const [cats, prods, pkgs, footerRow, pages, posts, redirects, media, leads, users, invites, newsRows, actRows, tplRows] = await Promise.all([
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
      client.query('SELECT * FROM invites ORDER BY created_at DESC'),
      client.query('SELECT * FROM newsletter ORDER BY created_at DESC'),
      client.query('SELECT * FROM activity_log ORDER BY created_at DESC LIMIT 100'),
      client.query('SELECT * FROM section_templates ORDER BY created_at DESC')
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
        id: p.id, slug: p.slug || undefined, tag: p.tag || '', stockStatus: p.stock_status || 'in_stock',
        specs: Array.isArray(p.specs_json) ? p.specs_json : [],
        documents: Array.isArray(p.documents_json) ? p.documents_json : [],
        categoryId: p.category_id, name: p.name, description: p.description, unit: p.unit,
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
        id: m.id, storageKey: m.storage_key, key: m.storage_key, url: `/api/media/${m.storage_key}`,
        sha256: m.sha256, mime: m.mime_type, mimeType: m.mime_type, sizeBytes: m.size_bytes,
        width: m.width, height: m.height, alt: m.alt,
        createdAt: m.created_at ? new Date(m.created_at).toISOString() : null
      })),
      leads: leads.rows.map((l) => ({
        id: l.id, reference: `MB-${String(l.id).slice(0, 6).toUpperCase()}`,
        name: l.name, contact: l.contact, message: l.message, idempotencyKey: l.idempotency_key,
        basket: l.basket_json || [], totalMinor: l.total_minor, status: l.status, notes: l.notes,
        read: Boolean(l.is_read), isRead: Boolean(l.is_read),
        createdAt: l.created_at ? new Date(l.created_at).toISOString() : null
      })),
      users: users.rows,
      invites: invites.rows.map((i) => ({
        id: i.id, email: i.email, role: i.role, status: i.status, createdAt: i.created_at ? new Date(i.created_at).toISOString() : null
      })),
      newsletter: newsRows.rows.map((n) => ({
        id: n.id, email: n.email, source: n.source || 'footer', createdAt: n.created_at ? new Date(n.created_at).toISOString() : null
      })),
      activityLog: actRows.rows.map((a) => ({
        id: a.id, actor: a.actor_email, action: a.action, target: a.target || '',
        at: a.created_at ? new Date(a.created_at).toISOString() : null
      })),
      sectionTemplates: tplRows.rows.map((t) => ({
        id: t.id, name: t.name, type: t.sec_type, section: t.payload_json || {},
        createdAt: t.created_at ? new Date(t.created_at).toISOString() : null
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
        clean.version || 7,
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

    const keepProductIds = clean.products.map((p) => p.id);
    if (keepProductIds.length > 0) {
      await client.query('DELETE FROM products WHERE NOT (id = ANY($1::text[]))', [keepProductIds]);
    } else {
      await client.query('DELETE FROM products');
    }

    const keepCategoryIds = clean.categories.map((c) => c.id);
    if (keepCategoryIds.length > 0) {
      await client.query('DELETE FROM categories WHERE NOT (id = ANY($1::text[]))', [keepCategoryIds]);
    }

    for (const [idx, p] of clean.products.entries()) {
      const catId = p.categoryId || clean.categories[0]?.id || 'cat-beef';
      await client.query(
        `INSERT INTO products (id, slug, tag, stock_status, specs_json, documents_json, category_id, name, description, unit, price_minor, offer_price_minor, on_offer, currency, image_ids_json, primary_media_id, sort_order, archived, sample, price_status, source_ref)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16,$17,$18,$19,$20,$21)
         ON CONFLICT (id) DO UPDATE SET
           slug=EXCLUDED.slug, tag=EXCLUDED.tag, stock_status=EXCLUDED.stock_status,
           specs_json=EXCLUDED.specs_json, documents_json=EXCLUDED.documents_json,
           category_id=EXCLUDED.category_id, name=EXCLUDED.name, description=EXCLUDED.description, unit=EXCLUDED.unit,
           price_minor=EXCLUDED.price_minor, offer_price_minor=EXCLUDED.offer_price_minor, on_offer=EXCLUDED.on_offer,
           currency=EXCLUDED.currency, image_ids_json=EXCLUDED.image_ids_json, primary_media_id=EXCLUDED.primary_media_id,
           sort_order=EXCLUDED.sort_order, archived=EXCLUDED.archived, sample=EXCLUDED.sample,
           price_status=EXCLUDED.price_status, source_ref=EXCLUDED.source_ref`,
        [
          p.id, p.slug || null, p.tag || '', p.stockStatus || 'in_stock',
          JSON.stringify(Array.isArray(p.specs) ? p.specs : []),
          JSON.stringify(Array.isArray(p.documents) ? p.documents : []),
          catId, p.name, p.description || '', p.unit || 'per kg', Math.max(0, Number(p.priceMinor || 0)),
          p.offerPriceMinor ?? null, Boolean(p.onOffer), p.currency || 'KES', JSON.stringify(p.imageIds || []),
          p.primaryMediaId || null, p.sortOrder ?? idx, Boolean(p.archived), Boolean(p.sample),
          p.priceStatus || 'sample', p.sourceRef || 'sample-seed'
        ]
      );
    }

    const keepPkgIds = clean.offerPackages.map((o) => o.id);
    if (keepPkgIds.length > 0) {
      await client.query('DELETE FROM offer_packages WHERE NOT (id = ANY($1::text[]))', [keepPkgIds]);
    } else {
      await client.query('DELETE FROM offer_packages');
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
          Math.max(0, Number(o.priceMinor || 0)), o.currency || 'KES', o.ctaLabel || 'Order', o.imageMediaId || null,
          o.alt || o.name, o.active !== false, o.sortOrder ?? idx, clean.updatedAt
        ]
      );
    }

    const keepPageIds = clean.pages.map((pg) => pg.id);
    if (keepPageIds.length > 0) {
      await client.query('DELETE FROM pages WHERE NOT (id = ANY($1::text[]))', [keepPageIds]);
    } else {
      await client.query('DELETE FROM pages');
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

    const keepPostIds = clean.posts.map((pt) => pt.id);
    if (keepPostIds.length > 0) {
      await client.query('DELETE FROM posts WHERE NOT (id = ANY($1::text[]))', [keepPostIds]);
    } else {
      await client.query('DELETE FROM posts');
    }

    for (const pt of clean.posts) {
      await client.query(
        `INSERT INTO posts (id, slug, title, status, archived, publish_at, category, tags_json, author, featured, hero_media_id, hero_alt, noindex, old_slugs_json, blocks_json, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb,$16)
         ON CONFLICT (id) DO UPDATE SET
           slug=EXCLUDED.slug, title=EXCLUDED.title, status=EXCLUDED.status, archived=EXCLUDED.archived,
           publish_at=EXCLUDED.publish_at, category=EXCLUDED.category, tags_json=EXCLUDED.tags_json,
           author=EXCLUDED.author, featured=EXCLUDED.featured, hero_media_id=EXCLUDED.hero_media_id,
           hero_alt=EXCLUDED.hero_alt, noindex=EXCLUDED.noindex, old_slugs_json=EXCLUDED.old_slugs_json,
           blocks_json=EXCLUDED.blocks_json, updated_at=EXCLUDED.updated_at`,
        [
          pt.id, pt.slug, pt.title, pt.status || 'draft', Boolean(pt.archived),
          pt.publishAt || null, pt.category || 'Guides', JSON.stringify(pt.tags || []),
          pt.author || 'Mtaa Counter', Boolean(pt.featured), pt.heroMediaId || null,
          pt.heroAlt || '', Boolean(pt.noindex), JSON.stringify(pt.oldSlugs || []),
          JSON.stringify(pt.blocks || []), clean.updatedAt
        ]
      );
    }

    for (const r of clean.redirects) {
      if (!r?.from || !r?.to) continue;
      await client.query(
        `INSERT INTO redirects (from_path, to_path, status_code)
         VALUES ($1,$2,$3)
         ON CONFLICT (from_path) DO UPDATE SET to_path=EXCLUDED.to_path, status_code=EXCLUDED.status_code`,
        [r.from, r.to, Number(r.statusCode || 301)]
      );
    }

    const keepMediaIds = clean.media.map((m) => m.id);
    if (keepMediaIds.length > 0) {
      await client.query('DELETE FROM media WHERE NOT (id = ANY($1::text[]))', [keepMediaIds]);
    } else {
      await client.query('DELETE FROM media');
    }

    for (const m of clean.media) {
      const storageKey = m.storageKey || m.key;
      if (!storageKey) continue;
      await client.query(
        `INSERT INTO media (id, storage_key, sha256, mime_type, size_bytes, width, height, alt)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (id) DO UPDATE SET alt=EXCLUDED.alt`,
        [m.id, storageKey, m.sha256 || m.id, m.mime || m.mimeType || 'image/jpeg', Number(m.sizeBytes || 0), m.width || null, m.height || null, m.alt || '']
      );
    }

    const keepLeadIds = clean.leads.map((l) => l.id);
    if (keepLeadIds.length > 0) {
      await client.query('DELETE FROM leads WHERE NOT (id = ANY($1::text[]))', [keepLeadIds]);
    } else {
      await client.query('DELETE FROM leads');
    }

    for (const l of clean.leads) {
      await client.query(
        `INSERT INTO leads (id, name, contact, message, idempotency_key, basket_json, total_minor, status, notes, is_read)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10)
         ON CONFLICT (idempotency_key) DO UPDATE SET
           status=EXCLUDED.status, notes=EXCLUDED.notes, is_read=EXCLUDED.is_read`,
        [l.id, l.name, l.contact, l.message, l.idempotencyKey || l.id, JSON.stringify(l.basket || []), Number(l.totalMinor || 0), l.status || 'pending', l.notes || '', Boolean(l.read ?? l.isRead)]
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

    for (const n of clean.newsletter) {
      if (!n?.email) continue;
      await client.query(
        `INSERT INTO newsletter (id, email, source)
         VALUES ($1,$2,$3)
         ON CONFLICT (email) DO NOTHING`,
        [n.id || `nl-${n.email}`, n.email, n.source || 'footer']
      );
    }

    for (const a of clean.activityLog.slice(0, 100)) {
      if (!a?.id) continue;
      await client.query(
        `INSERT INTO activity_log (id, actor_email, action, target)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (id) DO NOTHING`,
        [a.id, a.actor || 'owner', a.action || 'update', a.target || '']
      );
    }

    const keepTplIds = clean.sectionTemplates.map((t) => t.id).filter(Boolean);
    if (keepTplIds.length > 0) {
      await client.query('DELETE FROM section_templates WHERE NOT (id = ANY($1::text[]))', [keepTplIds]);
    } else {
      await client.query('DELETE FROM section_templates');
    }
    for (const t of clean.sectionTemplates) {
      if (!t?.id) continue;
      await client.query(
        `INSERT INTO section_templates (id, name, sec_type, payload_json)
         VALUES ($1,$2,$3,$4::jsonb)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, sec_type=EXCLUDED.sec_type, payload_json=EXCLUDED.payload_json`,
        [t.id, t.name || 'Saved Section', t.type || 'text', JSON.stringify(t.section || {})]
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

export async function readStoreAsync() {
  if (hasPostgresConfig()) {
    return readStorePg();
  }
  return readStore();
}

export async function writeStoreAsync(nextData) {
  if (hasPostgresConfig()) {
    return writeStorePg(nextData);
  }
  return writeStore(nextData);
}

export function getStorageMode() {
  if (hasPostgresConfig()) return 'postgresql';
  return STORE_MODE;
}
