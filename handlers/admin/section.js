import crypto from 'node:crypto';
import { readStoreAsync, writeStoreAsync, recordActivity } from '../../lib/store.js';
import { verifySessionCookie, isSameOrigin, allowed } from '../../lib/security.js';
import { THEME_PRESETS, validateTheme, validatePostBlocks, buildOrderLinks } from '../../lib/rules.js';
import { safeUrl, nonNilArray, normalizePhone } from '../../lib/domain.js';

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
    href: safeUrl(String(item?.href || '#').trim().slice(0, 240), '#'),
    kind: String(item?.kind || 'link'),
    children: depth < 2 ? normalizeMenuTree(item?.children || [], depth + 1) : []
  }));
}

function reorderByIds(list, ids) {
  const map = new Map(list.map((item) => [item.id, item]));
  const ordered = [];
  for (const id of ids) {
    const found = map.get(id);
    if (found) {
      ordered.push(found);
      map.delete(id);
    }
  }
  for (const rest of map.values()) ordered.push(rest);
  return ordered.map((item, idx) => ({ ...item, sortOrder: idx }));
}

export default async function handler(req, res) {
  if (!['PUT', 'POST', 'DELETE'].includes(req.method)) {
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

  const actionBySection = {
    theme: 'theme:write',
    settings: 'settings:write',
    invites: 'users:manage',
    leads: op === 'delete' ? 'leads:delete' : 'leads:write',
    offers: 'offers:write',
    offer_packages: 'offers:write',
    branches: 'branches:write',
    holidays: 'holidays:write',
    site_wording: 'wording:write'
  };
  const requiredAction = actionBySection[section] || 'content:write';
  if (!allowed(session.role || 'owner', requiredAction)) {
    return res.status(403).json({ error: `Role "${session.role || 'public'}" is not permitted to perform "${requiredAction}".` });
  }

  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });
  const d = store.data;

  d.pages = Array.isArray(d.pages) ? d.pages : [];
  d.posts = Array.isArray(d.posts) ? d.posts : [];
  d.redirects = Array.isArray(d.redirects) ? d.redirects : [];
  d.categories = Array.isArray(d.categories) ? d.categories : [];
  d.products = Array.isArray(d.products) ? d.products : [];
  d.offerPackages = Array.isArray(d.offerPackages) ? d.offerPackages : [];
  d.leads = Array.isArray(d.leads) ? d.leads : [];
  d.invites = Array.isArray(d.invites) ? d.invites : [];
  d.newsletter = Array.isArray(d.newsletter) ? d.newsletter : [];
  d.menus = d.menus && typeof d.menus === 'object' ? d.menus : {};
  d.menus.header = normalizeMenuTree(d.menus.header || []);
  d.menus.footer = normalizeMenuTree(d.menus.footer || []);

  let meta = {};

  switch (section) {
    case 'branding': {
      const siteName = String(payload?.siteName ?? d.branding?.siteName ?? 'MtaaButchery').trim();
      if (!siteName) {
        return res.status(422).json({
          error: 'Validation failed',
          errors: [{ path: 'siteName', label: 'Site name', message: 'Site name is required.' }]
        });
      }
      d.branding = {
        ...d.branding,
        siteName: siteName.slice(0, 80),
        tagline: String(payload?.tagline ?? d.branding?.tagline ?? '').trim().slice(0, 120),
        offer: String(payload?.offer ?? d.branding?.offer ?? '').trim().slice(0, 400),
        logoMediaId: payload?.logoMediaId !== undefined ? (payload.logoMediaId || null) : (d.branding?.logoMediaId || null),
        faviconMediaId: payload?.faviconMediaId !== undefined ? (payload.faviconMediaId || null) : (d.branding?.faviconMediaId || null)
      };
      break;
    }

    case 'settings': {
      const nextSocials = payload?.socials && typeof payload.socials === 'object'
        ? {
            facebook: safeUrl(payload.socials.facebook, ''),
            x: safeUrl(payload.socials.x, ''),
            instagram: safeUrl(payload.socials.instagram, ''),
            linkedin: safeUrl(payload.socials.linkedin, ''),
            youtube: safeUrl(payload.socials.youtube, ''),
            tiktok: safeUrl(payload.socials.tiktok, '')
          }
        : (d.settings?.socials || {});
      d.settings = {
        ...d.settings,
        email: String(payload?.email ?? d.settings?.email ?? '').trim().slice(0, 160),
        whatsapp: normalizePhone(payload?.whatsapp ?? d.settings?.whatsapp ?? '') || String(payload?.whatsapp ?? d.settings?.whatsapp ?? '').replace(/[^0-9]/g, '').slice(0, 20),
        phone: String(payload?.phone ?? d.settings?.phone ?? '').trim().slice(0, 40),
        address: String(payload?.address ?? d.settings?.address ?? '').trim().slice(0, 200),
        blogEnabled: payload?.blogEnabled !== undefined ? Boolean(payload.blogEnabled) : Boolean(d.settings?.blogEnabled),
        commerceEnabled: payload?.commerceEnabled !== undefined ? Boolean(payload.commerceEnabled) : (d.settings?.commerceEnabled !== false),
        portfolioEnabled: payload?.portfolioEnabled !== undefined ? Boolean(payload.portfolioEnabled) : (d.settings?.portfolioEnabled !== false),
        socials: nextSocials
      };
      break;
    }

    case 'schedule': {
      const validDays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
      const nextHours = { ...(d.schedule?.hours || {}) };
      if (payload?.hours && typeof payload.hours === 'object') {
        for (const day of validDays) {
          if (payload.hours[day]) {
            nextHours[day] = {
              closed: Boolean(payload.hours[day].closed),
              open: String(payload.hours[day].open || '08:00').slice(0, 5),
              close: String(payload.hours[day].close || '19:00').slice(0, 5)
            };
          }
        }
      }
      d.schedule = {
        ...(d.schedule || {}),
        timezone: String(payload?.timezone || d.schedule?.timezone || 'Africa/Nairobi').trim(),
        hours: nextHours,
        closedTickerMessage: String(payload?.closedTickerMessage ?? d.schedule?.closedTickerMessage ?? '').slice(0, 280),
        closedOrderMessage: String(payload?.closedOrderMessage ?? d.schedule?.closedOrderMessage ?? '').slice(0, 400)
      };
      break;
    }

    case 'theme': {
      if (op === 'reset') {
        d.theme = { ...THEME_PRESETS.editorialWarm };
        d.draftTheme = null;
        break;
      }
      if (op === 'discard') {
        d.draftTheme = null;
        break;
      }
      const candidate = payload?.theme || payload;
      const errors = validateTheme(candidate);
      if (errors.length > 0) {
        return res.status(422).json({ error: 'Theme validation failed. Contrast must meet 7:1 for body text.', errors });
      }
      const cleanTheme = {
        id: String(candidate.id || 'custom').slice(0, 40),
        label: String(candidate.label || 'Custom Theme').slice(0, 60),
        bg: candidate.bg,
        surface: candidate.surface,
        surfaceAlt: candidate.surfaceAlt,
        text: candidate.text,
        muted: candidate.muted,
        primary: candidate.primary,
        primaryInk: candidate.primaryInk,
        accent: candidate.accent,
        line: candidate.line,
        ring: candidate.ring,
        headingFont: candidate.headingFont,
        bodyFont: candidate.bodyFont
      };
      if (op === 'draft') {
        d.draftTheme = cleanTheme;
      } else {
        d.theme = cleanTheme;
        d.draftTheme = null;
      }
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
        d.menus.spotlight = {
          title: String(payload.spotlight.title ?? d.menus.spotlight?.title ?? '').trim().slice(0, 80),
          pitch: String(payload.spotlight.pitch ?? d.menus.spotlight?.pitch ?? '').trim().slice(0, 200),
          ctaLabel: String(payload.spotlight.ctaLabel ?? d.menus.spotlight?.ctaLabel ?? 'Explore').trim().slice(0, 40),
          ctaHref: safeUrl(payload.spotlight.ctaHref ?? d.menus.spotlight?.ctaHref ?? '#featured', '#featured'),
          mediaId: payload.spotlight.mediaId !== undefined ? (payload.spotlight.mediaId || null) : (d.menus.spotlight?.mediaId || null)
        };
      }
      break;
    }

    case 'categories': {
      if (op === 'reorder') {
        d.categories = reorderByIds(d.categories, Array.isArray(payload?.order) ? payload.order : []);
        break;
      }
      if (op === 'archive') {
        const cat = d.categories.find((c) => c.id === payload?.id);
        if (!cat) return res.status(404).json({ error: 'Category not found.' });
        cat.archived = true;
        break;
      }
      if (op === 'restore') {
        const cat = d.categories.find((c) => c.id === payload?.id);
        if (!cat) return res.status(404).json({ error: 'Category not found.' });
        cat.archived = false;
        break;
      }
      if (op === 'delete') {
        const targetId = payload?.id;
        const hasActiveProducts = d.products.some((p) => p.categoryId === targetId && !p.archived);
        if (hasActiveProducts) {
          return res.status(409).json({
            error: 'Move or archive products in this category before deleting it.'
          });
        }
        d.categories = d.categories.filter((c) => c.id !== targetId);
        break;
      }
      const catInput = payload?.category || payload;
      const name = String(catInput?.name || '').trim();
      if (name.length < 2 || name.length > 60) {
        return res.status(422).json({
          error: 'Validation failed',
          errors: [{ path: 'name', label: 'Category name', message: 'Enter a category name (2-60 characters).' }]
        });
      }
      const id = String(catInput?.id || `cat-${slugify(name)}-${crypto.randomUUID().slice(0, 4)}`);
      const slug = slugify(catInput?.slug || name);
      const conflict = d.categories.find((c) => c.slug === slug && c.id !== id);
      if (conflict) {
        return res.status(409).json({ error: 'A category with that slug already exists.' });
      }
      const idx = d.categories.findIndex((c) => c.id === id);
      const nextCat = {
        id,
        name,
        slug,
        tagline: String(catInput?.tagline || '').trim().slice(0, 120),
        sortOrder: idx >= 0 ? d.categories[idx].sortOrder : d.categories.length,
        showInNav: catInput?.showInNav !== false,
        promoOnly: Boolean(catInput?.promoOnly),
        archived: Boolean(catInput?.archived),
        imageMediaId: catInput?.imageMediaId !== undefined ? (catInput.imageMediaId || null) : (idx >= 0 ? d.categories[idx].imageMediaId : null),
        imageUrl: catInput?.imageUrl !== undefined ? safeUrl(catInput.imageUrl, '') : (idx >= 0 ? (d.categories[idx].imageUrl || '') : '')
      };
      if (idx >= 0) d.categories[idx] = nextCat;
      else d.categories.push(nextCat);
      meta = { category: nextCat };
      break;
    }

    case 'products': {
      if (op === 'reorder') {
        d.products = reorderByIds(d.products, Array.isArray(payload?.order) ? payload.order : []);
        break;
      }
      if (op === 'archive') {
        const prod = d.products.find((p) => p.id === payload?.id);
        if (!prod) return res.status(404).json({ error: 'Product not found.' });
        prod.archived = true;
        break;
      }
      if (op === 'restore') {
        const prod = d.products.find((p) => p.id === payload?.id);
        if (!prod) return res.status(404).json({ error: 'Product not found.' });
        prod.archived = false;
        break;
      }
      if (op === 'delete') {
        d.products = d.products.filter((p) => p.id !== payload?.id);
        break;
      }
      const pInput = payload?.product || payload;
      const name = String(pInput?.name || '').trim();
      const priceMinor = Math.round(Number(pInput?.priceMinor ?? -1));
      const errors = [];
      if (name.length < 2 || name.length > 120) {
        errors.push({ path: 'name', label: 'Product name', message: 'Enter a name between 2 and 120 characters.' });
      }
      if (!Number.isSafeInteger(priceMinor) || priceMinor < 0) {
        errors.push({ path: 'priceMinor', label: 'Price', message: 'Enter a valid non-negative price.' });
      }
      const onOffer = Boolean(pInput?.onOffer);
      const offerPriceMinor = onOffer && pInput?.offerPriceMinor !== '' && pInput?.offerPriceMinor !== null && pInput?.offerPriceMinor !== undefined
        ? Math.round(Number(pInput.offerPriceMinor))
        : null;
      if (onOffer && (!Number.isSafeInteger(offerPriceMinor) || offerPriceMinor < 0)) {
        errors.push({ path: 'offerPriceMinor', label: 'Offer price', message: 'Provide a valid offer price when Offer is enabled.' });
      }
      if (errors.length > 0) return res.status(422).json({ error: 'Validation failed', errors });

      const id = String(pInput?.id || `prod-${slugify(name).slice(0, 18)}-${crypto.randomUUID().slice(0, 4)}`);
      const idx = d.products.findIndex((p) => p.id === id);
      const categoryId = String(pInput?.categoryId || d.categories[0]?.id || '');
      if (categoryId && !d.categories.some((c) => c.id === categoryId)) {
        return res.status(422).json({ error: `Category "${categoryId}" does not exist.`, errors: [{ path: 'categoryId', label: 'Category', message: 'Choose a valid existing category.' }] });
      }
      const primaryMediaId = pInput?.primaryMediaId || pInput?.imageMediaId || null;
      const imageIds = Array.isArray(pInput?.imageIds)
        ? pInput.imageIds.filter(Boolean)
        : (primaryMediaId ? [primaryMediaId] : (idx >= 0 ? (d.products[idx].imageIds || []) : []));

      const nextProd = {
        id,
        slug: slugify(pInput?.slug || name),
        categoryId,
        name,
        description: String(pInput?.description || '').trim().slice(0, 800),
        unit: String(pInput?.unit || 'per kg').trim().slice(0, 40),
        tag: String(pInput?.tag || '').trim().slice(0, 40),
        groupKey: String(pInput?.groupKey ?? (idx >= 0 ? d.products[idx].groupKey : '') ?? '').trim().slice(0, 60),
        variantLabel: String(pInput?.variantLabel ?? (idx >= 0 ? d.products[idx].variantLabel : '') ?? '').trim().slice(0, 40),
        isAlcoholic: pInput?.isAlcoholic !== undefined ? Boolean(pInput.isAlcoholic) : Boolean(idx >= 0 ? d.products[idx].isAlcoholic : false),
        featured: pInput?.featured !== undefined ? Boolean(pInput.featured) : Boolean(idx >= 0 ? d.products[idx].featured : false),
        imageUrl: pInput?.imageUrl !== undefined ? safeUrl(pInput.imageUrl, '') : (idx >= 0 ? (d.products[idx].imageUrl || '') : ''),
        priceMinor,
        offerPriceMinor,
        onOffer,
        currency: String(pInput?.currency || 'KES').trim() || 'KES',
        stockStatus: ['in_stock', 'out_of_stock', 'made_to_order'].includes(pInput?.stockStatus) ? pInput.stockStatus : 'in_stock',
        specs: Array.isArray(pInput?.specs)
          ? pInput.specs.filter((sp) => sp && sp.label).map((sp) => ({ label: String(sp.label).slice(0, 60), value: String(sp.value || '').slice(0, 120) })).slice(0, 20)
          : (idx >= 0 && Array.isArray(d.products[idx].specs) ? d.products[idx].specs : []),
        documents: Array.isArray(pInput?.documents) ? pInput.documents : (idx >= 0 && Array.isArray(d.products[idx].documents) ? d.products[idx].documents : []),
        primaryMediaId,
        imageIds,
        sortOrder: idx >= 0 ? (d.products[idx].sortOrder ?? idx) : d.products.length,
        archived: Boolean(pInput?.archived),
        sample: Boolean(pInput?.sample),
        priceStatus: pInput?.sample ? 'sample' : 'approved',
        sourceRef: idx >= 0 ? (d.products[idx].sourceRef || 'admin') : 'admin'
      };
      if (idx >= 0) d.products[idx] = nextProd;
      else d.products.unshift(nextProd);
      meta = { product: nextProd };
      break;
    }

    case 'pages': {
      const page = payload?.page || payload;
      if (op === 'duplicate') {
        const srcPage = d.pages.find((p) => p.id === (page?.id || payload?.id));
        if (!srcPage) return res.status(404).json({ error: 'Page not found.' });
        const shortId = crypto.randomUUID().slice(0, 4);
        const dup = {
          ...JSON.parse(JSON.stringify(srcPage)),
          id: `pg-${crypto.randomUUID().slice(0, 8)}`,
          title: `${srcPage.title} (Copy)`,
          slug: `${slugify(srcPage.slug || srcPage.title)}-${shortId}`,
          status: 'draft',
          archived: false
        };
        d.pages.push(dup);
        meta = { page: dup };
        break;
      }
      if (op === 'archive') {
        const found = d.pages.find((p) => p.id === page?.id);
        if (!found) return res.status(404).json({ error: 'Page not found.' });
        found.archived = true;
        found.status = 'archived';
        break;
      }
      if (op === 'restore') {
        const found = d.pages.find((p) => p.id === page?.id);
        if (!found) return res.status(404).json({ error: 'Page not found.' });
        found.archived = false;
        found.status = 'draft';
        break;
      }
      if (op === 'delete') {
        d.pages = d.pages.filter((p) => p.id !== page?.id);
        break;
      }
      const id = String(page?.id || `pg-${crypto.randomUUID().slice(0, 8)}`);
      const idx = d.pages.findIndex((p) => p.id === id);
      const slug = slugify(page?.slug || page?.title || id);
      const oldSlug = idx >= 0 ? d.pages[idx].slug : null;
      if (oldSlug && oldSlug !== slug && oldSlug !== 'home') {
        d.redirects.unshift({ from: `/p/${oldSlug}`, to: `/p/${slug}`, statusCode: 301 });
      }
      const nextPage = {
        id,
        slug,
        title: String(page?.title || 'Untitled Page').trim().slice(0, 120),
        status: ['draft', 'published', 'archived'].includes(page?.status) ? page.status : 'draft',
        archived: Boolean(page?.archived),
        metaTitle: String(page?.metaTitle || '').trim().slice(0, 120),
        metaDescription: String(page?.metaDescription || '').trim().slice(0, 240),
        noindex: Boolean(page?.noindex),
        shareImageMediaId: page?.shareImageMediaId || null,
        sections: Array.isArray(page?.sections) ? page.sections : (idx >= 0 ? d.pages[idx].sections : [])
      };
      if (idx >= 0) d.pages[idx] = nextPage;
      else d.pages.push(nextPage);
      meta = { page: nextPage };
      break;
    }

    case 'section_templates': {
      d.sectionTemplates = Array.isArray(d.sectionTemplates) ? d.sectionTemplates : [];
      if (op === 'delete') {
        d.sectionTemplates = d.sectionTemplates.filter((t) => t.id !== payload?.id);
        break;
      }
      const sec = payload?.section || payload;
      const tpl = {
        id: String(payload?.id || `tpl-${crypto.randomUUID().slice(0, 8)}`),
        name: String(payload?.name || sec?.heading || 'Saved Section').trim().slice(0, 80),
        type: String(sec?.type || 'text'),
        section: {
          type: String(sec?.type || 'text'),
          eyebrow: String(sec?.eyebrow || '').trim(),
          heading: String(sec?.heading || '').trim(),
          body: String(sec?.body || '').trim(),
          ctaLabel: String(sec?.ctaLabel || 'Order').trim(),
          ctaHref: safeUrl(sec?.ctaHref || '#categories', '#categories'),
          mediaPosition: ['left', 'right', 'top', 'full'].includes(sec?.mediaPosition) ? sec.mediaPosition : 'right',
          imageMediaId: sec?.imageMediaId || null,
          alt: String(sec?.alt || '').trim()
        },
        createdAt: new Date().toISOString()
      };
      d.sectionTemplates.unshift(tpl);
      meta = { template: tpl };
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
          ctaHref: safeUrl(payload?.sec?.ctaHref || '#categories', '#categories'),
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
        page.sections = reorderByIds(page.sections, Array.isArray(payload?.order) ? payload.order : []);
      }
      break;
    }

    case 'posts': {
      const post = payload?.post || payload;
      if (op === 'archive') {
        const found = d.posts.find((p) => p.id === post?.id);
        if (!found) return res.status(404).json({ error: 'Post not found.' });
        found.archived = true;
        found.status = 'archived';
        break;
      }
      if (op === 'restore') {
        const found = d.posts.find((p) => p.id === post?.id);
        if (!found) return res.status(404).json({ error: 'Post not found.' });
        found.archived = false;
        found.status = 'draft';
        break;
      }
      if (op === 'delete') {
        d.posts = d.posts.filter((p) => p.id !== post?.id);
        break;
      }
      const title = String(post?.title || '').trim();
      if (title.length < 3) {
        return res.status(422).json({
          error: 'Validation failed',
          errors: [{ path: 'title', label: 'Post title', message: 'Enter a post title (3+ characters).' }]
        });
      }
      const { errors: blockErrors, cleaned: cleanedBlocks } = validatePostBlocks(post?.blocks || []);
      if (blockErrors.length > 0) {
        return res.status(422).json({ error: 'Invalid post blocks', errors: blockErrors });
      }
      const id = String(post?.id || `post-${crypto.randomUUID().slice(0, 8)}`);
      const idx = d.posts.findIndex((p) => p.id === id);
      const slug = slugify(post?.slug || title);
      const oldSlugs = idx >= 0 ? [...(d.posts[idx].oldSlugs || [])] : [];
      if (idx >= 0 && d.posts[idx].slug && d.posts[idx].slug !== slug) {
        if (!oldSlugs.includes(d.posts[idx].slug)) oldSlugs.push(d.posts[idx].slug);
        d.redirects.unshift({ from: `/blog/${d.posts[idx].slug}`, to: `/blog/${slug}`, statusCode: 301 });
      }
      const nextPost = {
        id,
        slug,
        title: title.slice(0, 140),
        status: ['draft', 'scheduled', 'published', 'archived'].includes(post?.status) ? post.status : 'draft',
        archived: Boolean(post?.archived),
        publishAt: post?.publishAt ? new Date(post.publishAt).toISOString() : new Date().toISOString(),
        excerpt: String(post?.excerpt || '').trim().slice(0, 300),
        category: String(post?.category || 'Guides').trim().slice(0, 60),
        tags: Array.isArray(post?.tags)
          ? post.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12)
          : String(post?.tagsText || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 12),
        author: String(post?.author || 'Mtaa Counter').trim().slice(0, 80),
        featured: Boolean(post?.featured),
        heroMediaId: post?.heroMediaId || null,
        heroAlt: String(post?.heroAlt || '').trim().slice(0, 240),
        noindex: Boolean(post?.noindex),
        sample: Boolean(post?.sample),
        oldSlugs,
        blocks: cleanedBlocks
      };
      if (idx >= 0) d.posts[idx] = nextPost;
      else d.posts.unshift(nextPost);
      meta = { post: nextPost };
      break;
    }

    case 'offer_packages': {
      const pkg = payload?.pkg || payload;
      if (op === 'delete') {
        d.offerPackages = d.offerPackages.filter((p) => p.id !== pkg?.id);
        break;
      }
      if (op === 'reorder') {
        d.offerPackages = reorderByIds(d.offerPackages, Array.isArray(payload?.order) ? payload.order : []);
        break;
      }
      const name = String(pkg?.name || '').trim();
      const priceMinor = Math.round(Number(pkg?.priceMinor ?? -1));
      if (!name || !Number.isSafeInteger(priceMinor) || priceMinor < 0) {
        return res.status(422).json({
          error: 'Validation failed',
          errors: [{ path: 'name', label: 'Package name', message: 'Provide a valid name and non-negative price.' }]
        });
      }
      const nextPkg = {
        id: String(pkg?.id || `pkg-${crypto.randomUUID().slice(0, 8)}`),
        eyebrow: String(pkg?.eyebrow || 'OFFER PACKAGE').trim().slice(0, 60),
        name: name.slice(0, 120),
        description: String(pkg?.description || '').trim().slice(0, 600),
        bullets: Array.isArray(pkg?.bullets)
          ? pkg.bullets.map((b) => String(b).trim()).filter(Boolean).slice(0, 10)
          : String(pkg?.bulletsText || '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10),
        priceMinor,
        currency: String(pkg?.currency || 'KES').trim() || 'KES',
        ctaLabel: String(pkg?.ctaLabel || 'Order').trim().slice(0, 40) || 'Order',
        imageMediaId: pkg?.imageMediaId || null,
        imageUrl: pkg?.imageUrl !== undefined ? safeUrl(pkg.imageUrl, '') : '',
        alt: String(pkg?.alt || name).trim().slice(0, 240),
        startsAt: pkg?.startsAt ? new Date(pkg.startsAt).toISOString() : null,
        endsAt: pkg?.endsAt ? new Date(pkg.endsAt).toISOString() : null,
        active: pkg?.active !== false,
        sample: Boolean(pkg?.sample)
      };
      const idx = d.offerPackages.findIndex((p) => p.id === nextPkg.id);
      if (idx >= 0) d.offerPackages[idx] = nextPkg;
      else d.offerPackages.unshift(nextPkg);
      meta = { pkg: nextPkg };
      break;
    }

    case 'leads': {
      const id = String(payload?.id || '');
      if (op === 'delete') {
        d.leads = d.leads.filter((l) => l.id !== id);
        break;
      }
      const lead = d.leads.find((l) => l.id === id);
      if (!lead) return res.status(404).json({ error: 'Order/enquiry not found.' });
      if (op === 'mark_read') { lead.read = true; lead.isRead = true; }
      else if (op === 'mark_unread') { lead.read = false; lead.isRead = false; }
      else {
        if (payload?.status && ['pending', 'confirmed', 'handled', 'cancelled'].includes(payload.status)) {
          lead.status = payload.status;
          lead.handledBy = session.email;
          lead.handledAt = new Date().toISOString();
        }
        if (payload?.notes !== undefined) lead.notes = String(payload.notes).slice(0, 1000);
        if (payload?.read !== undefined) { lead.read = Boolean(payload.read); lead.isRead = Boolean(payload.read); }
      }
      meta = { lead: { ...lead, ...buildOrderLinks(lead, d.settings, d.branding?.siteName || 'MtaaButchery') } };
      break;
    }

    case 'footer': {
      const cols = Array.isArray(payload?.columns)
        ? payload.columns.slice(0, 4).map((col) => ({
            title: String(col?.title || 'Links').trim().slice(0, 40),
            links: Array.isArray(col?.links)
              ? col.links.slice(0, 10).map((lnk) => ({
                  label: String(lnk?.label || 'Link').trim().slice(0, 48),
                  href: safeUrl(lnk?.href || '#', '#')
                }))
              : []
          }))
        : null;
      d.footerConfig = {
        ...(d.footerConfig || {}),
        columns: cols || (d.footerConfig?.columns || []),
        newsletterTitle: String(payload?.newsletterTitle ?? d.footerConfig?.newsletterTitle ?? "Butcher's Dispatch").slice(0, 80),
        newsletterCopy: String(payload?.newsletterCopy ?? d.footerConfig?.newsletterCopy ?? '').slice(0, 220),
        newsletterPlaceholder: String(payload?.newsletterPlaceholder ?? d.footerConfig?.newsletterPlaceholder ?? 'you@example.com').slice(0, 60),
        copyright: String(payload?.copyright ?? d.footerConfig?.copyright ?? '© 2026 MtaaButchery.').slice(0, 140),
        rightNote: String(payload?.rightNote ?? d.footerConfig?.rightNote ?? '').slice(0, 140),
        showWatermark: Boolean(payload?.showWatermark)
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
      const origin = process.env.SITE_URL || `http://${req.headers.host || 'localhost:3000'}`;
      const studioPath = process.env.ADMIN_PATH || '/bone';
      const studioUrl = `${origin.replace(/\/+$/, '')}${studioPath}`;
      const subject = encodeURIComponent(`Invite to ${d.branding?.siteName || 'MtaaButchery'} (${role})`);
      const bodyText = `You have been invited as ${role} for ${d.branding?.siteName || 'MtaaButchery'}.\nDashboard: ${studioUrl}\nNote: No email provider is configured; share credentials securely out-of-band.`;
      meta = {
        invite,
        emailConfigured: false,
        mailtoHref: `mailto:${email}?subject=${subject}&body=${encodeURIComponent(bodyText)}`,
        copyText: `Invite: ${email} (${role}) -> ${studioUrl} [Email service not configured — no account was created automatically]`
      };
      break;
    }

    case 'offers': {
      d.offers = nonNilArray(d.offers);
      if (op === 'delete') {
        d.offers = d.offers.filter((o) => o.id !== payload?.id);
        break;
      }
      const title = String(payload?.title || '').trim();
      if (title.length < 2) {
        return res.status(422).json({ error: 'Offer title is required (2+ characters).' });
      }
      const nextOffer = {
        id: String(payload?.id || `off-${crypto.randomUUID().slice(0, 8)}`),
        title: title.slice(0, 120),
        description: String(payload?.description || '').trim().slice(0, 400),
        discountType: ['percent', 'fixed'].includes(payload?.discountType) ? payload.discountType : 'fixed',
        discountValueMinor: Math.max(0, Math.round(Number(payload?.discountValueMinor || 0))),
        targetType: ['all', 'category', 'product'].includes(payload?.targetType) ? payload.targetType : 'all',
        targetId: payload?.targetId ? String(payload.targetId).trim() : null,
        startsAt: payload?.startsAt ? new Date(payload.startsAt).toISOString() : null,
        endsAt: payload?.endsAt ? new Date(payload.endsAt).toISOString() : null,
        active: payload?.active !== false,
        sortOrder: Number.isFinite(Number(payload?.sortOrder)) ? Number(payload.sortOrder) : 0
      };
      const idx = d.offers.findIndex((o) => o.id === nextOffer.id);
      if (idx >= 0) d.offers[idx] = nextOffer;
      else d.offers.unshift(nextOffer);
      meta = { offer: nextOffer };
      break;
    }

    case 'branches': {
      d.branches = nonNilArray(d.branches);
      if (op === 'delete') {
        d.branches = d.branches.filter((b) => b.id !== payload?.id);
        break;
      }
      const name = String(payload?.name || '').trim();
      if (name.length < 2) {
        return res.status(422).json({ error: 'Branch name is required.' });
      }
      const rawLat = payload?.lat;
      const rawLng = payload?.lng;
      const rawRadius = payload?.radiusKm;
      const nextBranch = {
        id: String(payload?.id || `br-${crypto.randomUUID().slice(0, 8)}`),
        name: name.slice(0, 100),
        address: String(payload?.address || '').trim().slice(0, 200),
        phone: normalizePhone(payload?.phone || '') || String(payload?.phone || '').trim().slice(0, 30),
        lat: rawLat === '' || rawLat === null || rawLat === undefined ? null : Number(rawLat),
        lng: rawLng === '' || rawLng === null || rawLng === undefined ? null : Number(rawLng),
        radiusKm: rawRadius === '' || rawRadius === null || rawRadius === undefined ? null : Number(rawRadius),
        active: payload?.active !== false,
        sortOrder: d.branches.length
      };
      const idx = d.branches.findIndex((b) => b.id === nextBranch.id);
      if (idx >= 0) d.branches[idx] = nextBranch;
      else d.branches.push(nextBranch);
      meta = { branch: nextBranch };
      break;
    }

    case 'holidays': {
      d.holidays = nonNilArray(d.holidays);
      if (op === 'delete') {
        d.holidays = d.holidays.filter((h) => h.id !== payload?.id);
        break;
      }
      const dateStr = String(payload?.date || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return res.status(422).json({ error: 'Provide a valid holiday date (YYYY-MM-DD).' });
      }
      const nextHol = {
        id: String(payload?.id || `hol-${crypto.randomUUID().slice(0, 8)}`),
        date: dateStr,
        label: String(payload?.label || 'Public Holiday').trim().slice(0, 80),
        closedMessage: String(payload?.closedMessage || '').trim().slice(0, 280)
      };
      const idx = d.holidays.findIndex((h) => h.id === nextHol.id);
      if (idx >= 0) d.holidays[idx] = nextHol;
      else d.holidays.push(nextHol);
      d.holidays.sort((a, b) => a.date.localeCompare(b.date));
      meta = { holiday: nextHol };
      break;
    }

    case 'site_wording': {
      const nextWording = { ...(d.siteWording || {}) };
      if (payload && typeof payload === 'object') {
        for (const [k, v] of Object.entries(payload)) {
          if (k === 'section' || k === 'op' || k === 'payload') continue;
          if (typeof v === 'string') nextWording[k.slice(0, 60)] = v.trim().slice(0, 420);
        }
      }
      d.siteWording = nextWording;
      meta = { siteWording: nextWording };
      break;
    }

    default:
      return res.status(400).json({ error: `Unknown section: ${section}` });
  }

  recordActivity(d, session.email, `${section}:${op}`, payload?.name || payload?.title || payload?.id || section);

  const saved = await writeStoreAsync(d);
  if (!saved.ok) return res.status(500).json({ error: saved.error });

  const responseData = { ...(saved.data || d) };
  delete responseData.adminAuth;

  return res.status(200).json({
    ok: true,
    data: responseData,
    ...meta
  });
}
