import test from 'node:test';
import assert from 'node:assert/strict';
import { getScheduleStatus, isBusinessClosedNow, normalize, computeOverviewAnalytics } from '../lib/store.js';
import { stripChannelBinding } from '../lib/pg.js';
import { resolveRequestPath } from '../lib/router.js';
import {
  THEME_PRESETS,
  validateTheme,
  computeOrderTotals,
  formatOrderHandoffText,
  buildOrderLinks,
  FREE_DELIVERY_THRESHOLD_MINOR,
  STANDARD_DELIVERY_FEE_MINOR
} from '../lib/rules.js';
import {
  findMediaUsage,
  getImageDimensions
} from '../lib/media.js';
import {
  isWholeSegmentRoute,
  escapeHtml,
  safeUrl,
  slugify,
  isPostPublic,
  readingTimeMinutes,
  nonNilArray,
  normalizePhone,
  normalizeCustomerKey,
  isSocialKey,
  socialShort,
  heroSplit,
  shortRange,
  isHolidayClosedNow,
  isOfferActiveNow,
  isCategoryVisible,
  groupProductVariants,
  fuzzyScore,
  checkBranchDelivery
} from '../lib/domain.js';
import {
  hashPassword,
  verifyPassword,
  safeEqual,
  createSessionToken,
  verifySessionCookie,
  revokeSessionCookie,
  allowed
} from '../lib/security.js';
import {
  renderProductPageHtml,
  renderBlogPostHtml,
  render500Page,
  render404Page,
  renderCmsPageHtml,
  injectHomeMetaHtml,
  clampMetaDescription,
  resolveShareImage
} from '../lib/render.js';

// Bug 1: Unbraced arrow body / malformed input should never throw or corrupt state.
test('prop: getScheduleStatus is total and never throws on arbitrary schedules', () => {
  const samples = [
    undefined,
    {},
    { timezone: 'Africa/Nairobi', hours: {} },
    { timezone: 'Invalid/Zone', hours: { mon: { closed: false, open: 'bad', close: '08:00' } } },
    { timezone: 'Africa/Nairobi', hours: { thu: { closed: false, open: '00:00', close: '23:59' } } }
  ];
  for (const sched of samples) {
    const status = getScheduleStatus(sched, new Date('2026-12-31T04:20:00.000Z')); // 07:20 EAT
    assert.equal(typeof status.isClosedToday, 'boolean');
    assert.equal(typeof isBusinessClosedNow(sched, new Date('2026-12-31T04:20:00.000Z')), 'boolean');
  }
});

// Bug 2: Closed day flag must always dominate working-hours window.
test('prop: closed=true implies closed regardless of open/close times', () => {
  const hours = Object.fromEntries(
    ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [
      d,
      { closed: true, open: '00:00', close: '23:59' }
    ])
  );
  const sched = { timezone: 'Africa/Nairobi', hours };
  for (let day = 0; day < 7; day++) {
    const dt = new Date(Date.UTC(2026, 11, 28 + day, 9, 0, 0));
    assert.equal(isBusinessClosedNow(sched, dt), true);
  }
});

// Bug 3: Working-hours boundary monotonicity (outside [open, close] is closed).
test('prop: outside [open, close] in local timezone is closed when not 24h', () => {
  const sched = {
    timezone: 'Africa/Nairobi',
    hours: {
      thu: { closed: false, open: '08:00', close: '19:00' }
    }
  };
  // 2026-12-31 is Thursday. 04:00 UTC = 07:00 EAT (before 08:00)
  assert.equal(isBusinessClosedNow(sched, new Date('2026-12-31T04:00:00.000Z')), true);
  // 06:00 UTC = 09:00 EAT (inside 08:00-19:00)
  assert.equal(isBusinessClosedNow(sched, new Date('2026-12-31T06:00:00.000Z')), false);
  // 17:00 UTC = 20:00 EAT (after 19:00)
  assert.equal(isBusinessClosedNow(sched, new Date('2026-12-31T17:00:00.000Z')), true);
});

// Bug 4: Idempotency / basket minor-unit non-negativity.
test('prop: integer minor-unit basket totals are associative and non-negative', () => {
  const items = [
    { qty: 2, priceMinor: 85000 },
    { qty: 1, priceMinor: 59000 },
    { qty: 3, priceMinor: 70000 }
  ];
  const sumLR = items.reduce((acc, x) => acc + x.qty * x.priceMinor, 0);
  const sumRL = [...items].reverse().reduce((acc, x) => acc + x.qty * x.priceMinor, 0);
  assert.equal(sumLR, sumRL);
  assert.ok(Number.isSafeInteger(sumLR) && sumLR >= 0);
});

// Regression 5: All theme presets must pass 7:1 text contrast & 4.5:1 button contrast.
test('theme: all THEME_PRESETS pass validateTheme()', () => {
  const presets = Object.values(THEME_PRESETS);
  assert.ok(presets.length >= 4);
  for (const preset of presets) {
    const errs = validateTheme(preset);
    assert.deepEqual(errs, [], `Preset ${preset.id} failed validation: ${JSON.stringify(errs)}`);
  }
});

// Regression 6: Server-side C1 order math & hand-off link generation.
test('commerce: computeOrderTotals enforces integer minor units and free-delivery threshold', () => {
  const below = computeOrderTotals([{ id: 'custom-1', name: 'Ribeye', qty: 1, priceMinor: 200000 }]);
  assert.equal(below.subtotalMinor, 200000);
  assert.equal(below.deliveryMinor, STANDARD_DELIVERY_FEE_MINOR);
  assert.equal(below.totalMinor, 200000 + STANDARD_DELIVERY_FEE_MINOR);

  const above = computeOrderTotals([{ id: 'custom-2', name: 'Tomahawk Board', qty: 1, priceMinor: FREE_DELIVERY_THRESHOLD_MINOR }]);
  assert.equal(above.subtotalMinor, FREE_DELIVERY_THRESHOLD_MINOR);
  assert.equal(above.deliveryMinor, 0);
  assert.equal(above.totalMinor, FREE_DELIVERY_THRESHOLD_MINOR);

  const lead = {
    reference: 'MB-123456',
    name: 'Amina',
    contact: '+254700000000',
    currency: 'KES',
    subtotalMinor: above.subtotalMinor,
    deliveryMinor: above.deliveryMinor,
    totalMinor: above.totalMinor,
    basket: above.items
  };
  const handoff = formatOrderHandoffText(lead, 'MtaaButchery');
  assert.match(handoff, /MB-123456/);
  const links = buildOrderLinks(lead, { whatsapp: '+254700111222', email: 'orders@mtaabutchery.co.ke' }, 'MtaaButchery');
  assert.ok(links.whatsappUrl.startsWith('https://wa.me/254700111222?text='));
  assert.ok(links.mailtoUrl.startsWith('mailto:orders%40mtaabutchery.co.ke?'));
});

// Regression 7: normalize() never returns null arrays (G12).
test('store: normalize() guarantees non-null arrays across all collections', () => {
  const out = normalize({
    categories: null,
    products: null,
    offerPackages: null,
    pages: null,
    posts: null,
    redirects: null,
    media: null,
    leads: null,
    invites: null,
    newsletter: null,
    activityLog: null,
    sectionTemplates: null
  });
  for (const key of ['categories', 'products', 'offerPackages', 'pages', 'posts', 'redirects', 'media', 'leads', 'invites', 'newsletter', 'activityLog', 'sectionTemplates']) {
    assert.ok(Array.isArray(out[key]), `${key} must be an array`);
  }
});

// Regression 8: findMediaUsage covers branding, categories, products, offerPackages, spotlight, pages, posts.
test('media: findMediaUsage detects all content references', () => {
  const data = {
    branding: { logoMediaId: 'm-logo', faviconMediaId: 'm-fav' },
    menus: { spotlight: { mediaId: 'm-spot' } },
    categories: [{ id: 'c1', name: 'Beef', imageMediaId: 'm-cat' }],
    products: [{ id: 'p1', name: 'Ribeye', primaryMediaId: 'm-prod1', imageIds: ['m-prod2'] }],
    offerPackages: [{ id: 'op1', name: 'Board', imageMediaId: 'm-pkg' }],
    pages: [{ id: 'pg1', title: 'Home', shareImageMediaId: 'm-pgshare', sections: [{ id: 's1', imageMediaId: 'm-sec' }] }],
    posts: [{ id: 'pt1', title: 'Tips', heroMediaId: 'm-post' }]
  };
  for (const id of ['m-logo', 'm-fav', 'm-spot', 'm-cat', 'm-prod1', 'm-prod2', 'm-pkg', 'm-pgshare', 'm-sec', 'm-post']) {
    assert.ok(findMediaUsage(data, id).length >= 1, `Expected usage for ${id}`);
  }
  assert.equal(findMediaUsage(data, 'm-unused').length, 0);
});

// Regression 9: Whole-segment route matching and XSS/URL sanitization.
test('domain: isWholeSegmentRoute, escapeHtml, slugify, and safeUrl work as expected', () => {
  assert.equal(isWholeSegmentRoute('/blogs-and-seo', '/blog'), false);
  assert.equal(isWholeSegmentRoute('/blog', '/blog'), true);
  assert.equal(isWholeSegmentRoute('/blog/dry-aging', '/blog'), true);
  assert.equal(isWholeSegmentRoute('/blog/', '/blog'), true);
  assert.equal(escapeHtml('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  assert.equal(safeUrl('javascript:alert(1)', '#'), '#');
  assert.equal(safeUrl('https://mtaabutchery.co.ke/', '#'), 'https://mtaabutchery.co.ke/');
  assert.equal(slugify('21-Day Dry-Aged Tomahawk!'), '21-day-dry-aged-tomahawk');
});

// Regression 10: scrypt password hashing roundtrip and safeEqual.
test('security: hashPassword/verifyPassword roundtrip and safeEqual', () => {
  const hash = hashPassword('StrongButcheryPass#2027');
  assert.equal(verifyPassword('StrongButcheryPass#2027', hash), true);
  assert.equal(verifyPassword('WrongPassword#2027', hash), false);
  assert.equal(safeEqual('abc', 'abc'), true);
  assert.equal(safeEqual('abc', 'abd'), false);
});

// Regression 11: isPostPublic handles draft, archived, scheduled future, scheduled due, published.
test('domain: isPostPublic publishes scheduled posts only when publishAt <= now', () => {
  const now = Date.parse('2027-01-10T12:00:00.000Z');
  assert.equal(isPostPublic({ status: 'draft' }, now), false);
  assert.equal(isPostPublic({ status: 'published', archived: true }, now), false);
  assert.equal(isPostPublic({ status: 'published' }, now), true);
  assert.equal(isPostPublic({ status: 'scheduled', publishAt: '2027-01-11T00:00:00.000Z' }, now), false);
  assert.equal(isPostPublic({ status: 'scheduled', publishAt: '2027-01-09T00:00:00.000Z' }, now), true);
  assert.equal(isPostPublic({ status: 'published', publishAt: '2027-01-12T00:00:00.000Z' }, now), false);
});

// Regression 12: readingTimeMinutes computes sane minimum and scales with word count.
test('domain: readingTimeMinutes returns >= 1 and scales with word count', () => {
  assert.equal(readingTimeMinutes([]), 1);
  const words = Array(450).fill('nyama').join(' ');
  assert.ok(readingTimeMinutes([{ type: 'paragraph', text: words }]) >= 2);
});

// Regression 13: getImageDimensions parses PNG IHDR width/height accurately.
test('media: getImageDimensions parses PNG IHDR dimensions', () => {
  const png = Buffer.alloc(24);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  png.writeUInt32BE(13, 8);
  png.write('IHDR', 12, 'ascii');
  png.writeUInt32BE(1280, 16);
  png.writeUInt32BE(720, 20);
  assert.deepEqual(getImageDimensions(png, 'png'), { width: 1280, height: 720 });
});

// Regression 14: Logout revokes session token nonce immediately.
test('security: revokeSessionCookie invalidates an otherwise valid session token', () => {
  const token = createSessionToken('owner@example.com', 'owner');
  const req = { headers: { cookie: `mtaa_session=${encodeURIComponent(token)}` } };
  const verifiedBefore = verifySessionCookie(req);
  assert.ok(verifiedBefore && verifiedBefore.email === 'owner@example.com');
  revokeSessionCookie(req);
  assert.equal(verifySessionCookie(req), null);
});

// Regression 15: SSR renderers escape HTML and JSON-LD '<' characters safely.
test('render: product, blog, and 500 renderers escape untrusted HTML and JSON-LD', () => {
  const data = normalize({
    branding: { siteName: 'MtaaButchery' },
    settings: { blogEnabled: true, whatsapp: '254700000000' },
    categories: [{ id: 'cat-beef', name: 'Beef', slug: 'beef' }],
    products: [{
      id: 'p-xss',
      slug: 'xss-cut',
      categoryId: 'cat-beef',
      name: 'Ribeye </script><script>alert(1)</script>',
      description: 'Fresh <b>cut</b>',
      priceMinor: 150000,
      currency: 'KES',
      specs: [{ label: 'Origin', value: 'Laikipia' }]
    }],
    posts: [{
      id: 'pt-xss',
      slug: 'xss-post',
      status: 'published',
      title: 'Guide </script><img src=x onerror=alert(1)>',
      category: 'Guides',
      excerpt: 'Safe excerpt',
      publishAt: '2026-12-01T00:00:00.000Z',
      blocks: [{ type: 'paragraph', text: 'Hello **world**' }]
    }]
  });

  const prodHtml = renderProductPageHtml(data.products[0], data, 'https://mtaabutchery.co.ke');
  assert.ok(!prodHtml.includes('<script>alert(1)</script>'));
  assert.ok(prodHtml.includes('\\u003c/script>'));
  assert.ok(prodHtml.includes('Laikipia'));

  const postHtml = renderBlogPostHtml(data.posts[0], data.posts, data, 'https://mtaabutchery.co.ke');
  assert.ok(!postHtml.includes('<img src=x onerror=alert(1)>'));
  assert.ok(postHtml.includes('min read'));
  assert.ok(postHtml.includes('<strong>world</strong>'));

  const errHtml = render500Page(data.theme, 'MtaaButchery');
  assert.ok(errHtml.includes('Temporarily unable to load this page.'));
});

// Regression 16: Full OpenGraph & Twitter card tags with absolute URLs and 1200x630 fallback.
test('seo: homepage, product, and blog emit complete absolute OG and Twitter share cards', () => {
  const siteUrl = 'https://mtaabutchery.vercel.app';
  const data = normalize({
    branding: { siteName: 'MtaaButchery', tagline: 'Craft Kenyan Cuts', offer: 'Dry-aged Laikipia beef and spice blends.' },
    settings: { blogEnabled: true, commerceEnabled: true },
    categories: [{ id: 'cat-beef', name: 'Beef', slug: 'beef' }],
    products: [{ id: 'p1', slug: 'ribeye-steak', categoryId: 'cat-beef', name: 'Ribeye Steak', description: 'Grass-fed cut', priceMinor: 185000, currency: 'KES' }],
    posts: [{ id: 'pt1', slug: 'dry-aging-guide', status: 'published', title: 'Dry-Aging Guide', category: 'Guides', excerpt: 'How we age beef.', publishAt: '2026-12-01T00:00:00.000Z', blocks: [] }]
  });

  const homeHtml = injectHomeMetaHtml('<html><head><!-- OG_START --><title>old</title><!-- OG_END --></head></html>', data, siteUrl);
  assert.ok(homeHtml.includes(`property="og:url" content="${siteUrl}/"`));
  assert.ok(homeHtml.includes(`property="og:image" content="${siteUrl}/og-default.jpg"`));
  assert.ok(homeHtml.includes(`property="og:image:secure_url" content="${siteUrl}/og-default.jpg"`));
  assert.ok(homeHtml.includes('property="og:image:width" content="1200"'));
  assert.ok(homeHtml.includes('property="og:image:height" content="630"'));
  assert.ok(homeHtml.includes('name="twitter:card" content="summary_large_image"'));
  assert.ok(homeHtml.includes(`name="twitter:image" content="${siteUrl}/og-default.jpg"`));

  const prodHtml = renderProductPageHtml(data.products[0], data, siteUrl);
  assert.ok(prodHtml.includes('property="og:type" content="product"'));
  assert.ok(prodHtml.includes(`property="og:image" content="${siteUrl}/og-default.jpg"`));
  assert.ok(prodHtml.includes('property="product:price:amount" content="1850.00"'));
  assert.ok(prodHtml.includes('property="product:price:currency" content="KES"'));

  const postHtml = renderBlogPostHtml(data.posts[0], data.posts, data, siteUrl);
  assert.ok(postHtml.includes('property="og:type" content="article"'));
  assert.ok(postHtml.includes('property="article:published_time" content="2026-12-01T00:00:00.000Z"'));
  assert.ok(postHtml.includes(`property="og:image" content="${siteUrl}/og-default.jpg"`));
});

// Rule #1: Safe social key helpers never crash on short keys.
test('rule1: isSocialKey and socialShort handle short keys safely', () => {
  assert.equal(isSocialKey('blog'), false);
  assert.equal(isSocialKey('logo'), false);
  assert.equal(isSocialKey(''), false);
  assert.equal(isSocialKey('social_'), false);
  assert.equal(isSocialKey('social_ig'), true);
  assert.equal(isSocialKey('social_youtube'), true);
  assert.equal(socialShort('social_ig'), 'IG');
  assert.equal(socialShort('social_youtube'), 'YT');
  assert.equal(socialShort('blog'), '');
  assert.equal(socialShort('x'), '');
});

// Rule #6: Phone normalization on write and wa.me/ output.
test('rule6: normalizePhone converts local KE numbers to international digits-only format', () => {
  assert.equal(normalizePhone('0712 345 678'), '254712345678');
  assert.equal(normalizePhone('+254 712-345-678'), '254712345678');
  assert.equal(normalizePhone('00254712345678'), '254712345678');
  assert.equal(normalizePhone('712345678'), '254712345678');
  assert.equal(normalizePhone('customer@example.com'), '');
  assert.equal(normalizeCustomerKey('0712 345 678'), '254712345678');
  assert.equal(normalizeCustomerKey('USER@Example.com'), 'user@example.com');
});

// Neon Postgres helper: stripChannelBinding removes channel_binding param cleanly.
test('pg: stripChannelBinding strips channel_binding without mangling other params', () => {
  const neon = 'postgresql://ep-cool.neon.tech/neondb?sslmode=require&channel_binding=require';
  assert.equal(stripChannelBinding(neon), 'postgresql://ep-cool.neon.tech/neondb?sslmode=require');
  const plain = 'postgresql://localhost:5432/mtaa?sslmode=require';
  assert.equal(stripChannelBinding(plain), plain);
  assert.equal(stripChannelBinding(''), '');
});

// RBAC matrix: owner > manager > editor > viewer > public.
test('security: allowed RBAC matrix enforces strict least privilege', () => {
  assert.equal(allowed('owner', 'users:manage'), true);
  assert.equal(allowed('owner', 'media:delete'), true);
  assert.equal(allowed('manager', 'content:write'), true);
  assert.equal(allowed('manager', 'offers:write'), true);
  assert.equal(allowed('manager', 'users:manage'), false);
  assert.equal(allowed('editor', 'content:write'), true);
  assert.equal(allowed('editor', 'media:delete'), false);
  assert.equal(allowed('viewer', 'content:read'), true);
  assert.equal(allowed('viewer', 'content:write'), false);
  assert.equal(allowed('public', 'content:read'), false);
});

// Rule #9: shortRange restricts Range trimming to video MIME types only.
test('rule9: shortRange ignores images and parses valid video byte ranges', () => {
  assert.equal(shortRange('bytes=0-100', 5000, 'image/jpeg'), null);
  assert.equal(shortRange('bytes=0-100', 5000, 'image/png'), null);
  assert.deepEqual(shortRange('bytes=0-99', 5000, 'video/mp4'), { start: 0, end: 99, length: 100 });
  assert.deepEqual(shortRange('bytes=0-', 5000, 'video/webm'), { start: 0, end: 4999, length: 5000 });
  assert.equal(shortRange('bytes=6000-7000', 5000, 'video/mp4'), null);
});

// Rule #2, #3, #7: nonNilArray, promoOnly auto-hide, variant grouping, heroSplit.
test('rules2_3_7: nonNilArray, promoOnly category hiding, variant families, and heroSplit', () => {
  assert.deepEqual(nonNilArray(null), []);
  assert.deepEqual(nonNilArray(undefined), []);
  assert.deepEqual(heroSplit('Elevate Your Meat Experience.'), {
    lead: 'Elevate Your',
    rest: 'Meat Experience.'
  });

  const now = Date.parse('2027-01-02T10:00:00.000Z');
  const activeOffer = { active: true, startsAt: '2027-01-01T00:00:00Z', endsAt: '2027-01-10T00:00:00Z' };
  const expiredOffer = { active: true, startsAt: '2026-01-01T00:00:00Z', endsAt: '2026-02-01T00:00:00Z' };
  assert.equal(isOfferActiveNow(activeOffer, now), true);
  assert.equal(isOfferActiveNow(expiredOffer, now), false);

  const prods = [
    { id: 't1', categoryId: 'cat-steaks', groupKey: 'tomahawk', variantLabel: '1.2kg', name: 'Tomahawk', priceMinor: 280000 },
    { id: 't2', categoryId: 'cat-steaks', groupKey: 'tomahawk', variantLabel: '1.6kg', name: 'Tomahawk', priceMinor: 360000 },
    { id: 't3', categoryId: 'cat-choma', groupKey: 'tomahawk', variantLabel: 'Box', name: 'Tomahawk Box', priceMinor: 400000 },
    { id: 'r1', categoryId: 'cat-steaks', groupKey: null, name: 'Ribeye', priceMinor: 185000 }
  ];
  assert.equal(isCategoryVisible({ id: 'cat-promo', promoOnly: true, archived: false }, prods, now), false);
  assert.equal(isCategoryVisible({ id: 'cat-steaks', promoOnly: true, archived: false }, prods, now), true);
  assert.equal(isCategoryVisible({ id: 'cat-regular', promoOnly: false, archived: false }, prods, now), true);

  const groups = groupProductVariants(prods);
  assert.equal(groups.length, 3);
  const steakFam = groups.find((g) => g.groupKey === 'tomahawk' && g.categoryId === 'cat-steaks');
  assert.ok(steakFam && steakFam.variants.length === 2);
});

// v2.9 helpers: fuzzyScore, holidays, branch delivery pin check, analytics.
test('v29: fuzzyScore, holiday closures, branch delivery check, and overview analytics', () => {
  const sampleItem = { name: 'Ribeye Steak', description: 'Grass-fed Laikipia cut', tag: 'Dry-Aged' };
  assert.ok(fuzzyScore(sampleItem, 'rib', 'beef') > 0);
  assert.ok(fuzzyScore(sampleItem, 'rybey', 'beef') > 0 || fuzzyScore(sampleItem, 'ribey', 'beef') > 0);
  assert.equal(fuzzyScore(sampleItem, 'zzzzqqq', 'beef'), 0);

  const hol = [{ date: '2027-01-01', name: 'New Year' }];
  assert.equal(isHolidayClosedNow(hol, { timezone: 'Africa/Nairobi' }, new Date('2027-01-01T09:00:00Z')).holiday?.name, 'New Year');
  assert.equal(isHolidayClosedNow(hol, { timezone: 'Africa/Nairobi' }, new Date('2027-01-02T09:00:00Z')).isHolidayClosed, false);

  const noCoords = checkBranchDelivery({ id: 'b1', name: 'NoPin' }, { lat: -1.29, lng: 36.82 });
  assert.equal(noCoords.allowed, false);
  const hq = { id: 'br-hq', name: 'Westlands HQ', lat: -1.2647, lng: 36.8049, radiusKm: 15 };
  assert.equal(checkBranchDelivery(hq, { lat: -1.28, lng: 36.82 }).allowed, true);
  assert.equal(checkBranchDelivery(hq, { lat: -4.04, lng: 39.66 }).allowed, false); // Mombasa ~440km away

  const data = normalize({
    categories: [{ id: 'cat-steaks', name: 'Steaks' }],
    products: [{ id: 'p1', categoryId: 'cat-steaks', name: 'Ribeye' }],
    leads: [
      { id: 'l1', name: 'Amina', contact: '0712345678', totalMinor: 250000, createdAt: '2027-01-02T08:00:00Z', basket: [{ id: 'p1', name: 'Ribeye', qty: 2 }] },
      { id: 'l2', name: 'Amina', contact: '+254712345678', totalMinor: 150000, createdAt: '2027-01-01T08:00:00Z', basket: [{ id: 'p1', name: 'Ribeye', qty: 1 }] }
    ]
  });
  const an = computeOverviewAnalytics(data, Date.parse('2027-01-02T12:00:00Z'));
  assert.equal(an.totalOrders, 2);
  assert.equal(an.totalValueMinor, 400000);
  assert.equal(an.customers.length, 1);
  assert.equal(an.customers[0].orders, 2);
  assert.equal(an.topItems[0].qty, 3);
  assert.equal(an.last7Days.length, 7);
});

// Template SSR smoke test for variant pills, 18+ badge, CMS page, and 404.
test('render: variant pills, 18+ badge, CMS page, and 404 render cleanly', () => {
  const data = normalize({
    branding: { siteName: 'MtaaButchery' },
    settings: { whatsapp: '0712345678', commerceEnabled: true },
    categories: [{ id: 'cat-steaks', name: 'Steaks', slug: 'steaks' }],
    products: [
      { id: 't1', slug: 'tomahawk-12', categoryId: 'cat-steaks', groupKey: 'tomahawk', variantLabel: '1.2kg', name: 'Tomahawk', priceMinor: 280000, currency: 'KES', isAlcoholic: true },
      { id: 't2', slug: 'tomahawk-16', categoryId: 'cat-steaks', groupKey: 'tomahawk', variantLabel: '1.6kg', name: 'Tomahawk', priceMinor: 360000, currency: 'KES' }
    ]
  });
  const prodHtml = renderProductPageHtml(data.products[0], data, 'https://mtaabutchery.vercel.app');
  assert.ok(prodHtml.includes('18+'));
  assert.ok(prodHtml.includes('1.6kg'));
  assert.ok(prodHtml.includes('https://wa.me/254712345678'));
  assert.ok(prodHtml.includes('Back to top ↑'));

  const notFound = render404Page(data.theme, 'MtaaButchery', false);
  assert.ok(notFound.includes('Page Not Found'));

  const cmsHtml = renderCmsPageHtml({ title: 'About Us', slug: 'about', sections: [{ type: 'hero', heading: 'Our Craft', body: 'Pasture raised.' }] }, data, 'https://mtaabutchery.vercel.app');
  assert.ok(cmsHtml.includes('Our Craft'));
});

test('router: resolveRequestPath recovers original route across Vercel rewrites', () => {
  assert.equal(resolveRequestPath({ url: '/api/index?__path=/bone', headers: { host: 'x.vercel.app' } }), '/bone');
  assert.equal(resolveRequestPath({ url: '/api/index?__path=/api/index&__path=/bone', headers: { host: 'x.vercel.app' } }), '/bone');
  assert.equal(resolveRequestPath({ url: '/api/index', query: { __path: '/products/21-day-dry-aged-tomahawk/' }, headers: { host: 'x.vercel.app' } }), '/products/21-day-dry-aged-tomahawk');
  assert.equal(resolveRequestPath({ url: '/api/index', headers: { host: 'x.vercel.app', 'x-vercel-original-url': '/readyz?foo=1' } }), '/readyz');
  assert.equal(resolveRequestPath({ url: '/api/index', headers: { host: 'x.vercel.app', 'x-matched-path': '/item/tomahawk-reserve' } }), '/item/tomahawk-reserve');
  assert.equal(resolveRequestPath({ url: '/api/site', headers: { host: 'x.vercel.app' } }), '/api/site');
});

test('seo: clampMetaDescription stays <=158 chars and products/pages emit 1200x630 OG previews', () => {
  const longOffer = 'Pasture-raised Laikipia beef, dry-aged steaks, prime nyama choma cuts, heritage lamb & mbuzi, and small-batch Kenyan spice blends — cut to order and delivered chilled across Nairobi.';
  const clamped = clampMetaDescription(longOffer);
  assert.ok(clamped.length > 0 && clamped.length <= 158, `got length ${clamped.length}`);

  const siteUrl = 'https://mtaabutchery.vercel.app';
  const home = injectHomeMetaHtml(
    '<html><head><!-- OG_START --><title>old</title><!-- OG_END --></head></html>',
    normalize({ branding: { siteName: 'MtaaButchery', tagline: 'Craft Kenyan Cuts', offer: longOffer } }),
    siteUrl
  );
  const descMatch = home.match(/<meta name="description" content="([^"]*)"/);
  assert.ok(descMatch && descMatch[1].length <= 160, `home meta desc too long: ${descMatch?.[1]?.length}`);

  const unsplash = resolveShareImage(null, 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1000&q=80', siteUrl);
  assert.equal(unsplash.width, 1200);
  assert.equal(unsplash.height, 630);
  assert.ok(unsplash.url.includes('w=1200') && unsplash.url.includes('h=630'));

  const data = normalize({
    branding: { siteName: 'MtaaButchery' },
    settings: { commerceEnabled: true },
    categories: [{ id: 'cat-steaks', name: 'Ribeye & Steaks', slug: 'steaks' }],
    products: [{
      id: 'tomahawk-1',
      slug: '21-day-dry-aged-tomahawk',
      categoryId: 'cat-steaks',
      name: '21-Day Dry-Aged Tomahawk',
      variantLabel: '1.2kg Bone-In',
      description: longOffer,
      priceMinor: 485000,
      imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1000&q=80'
    }]
  });
  const prodHtml = renderProductPageHtml(data.products[0], data, siteUrl);
  assert.ok(prodHtml.includes('21-Day Dry-Aged Tomahawk (1.2kg Bone-In) — MtaaButchery'));
  assert.ok(prodHtml.includes('property="og:image:width" content="1200"'));
  assert.ok(prodHtml.includes('property="og:image:height" content="630"'));
  assert.ok(prodHtml.includes('photo-1607623814075-e51df1bdc82f'));

  const pageHtml = renderCmsPageHtml({
    title: 'About Our Butchery',
    slug: 'about',
    metaDescription: longOffer,
    sections: [{ type: 'hero', heading: 'Our Craft', body: 'Pasture raised.', imageUrl: 'https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=1800&q=85' }]
  }, data, siteUrl);
  assert.ok(pageHtml.includes('photo-1558030006-450675393462'));
  assert.ok(pageHtml.includes('property="og:image:width" content="1200"'));
  assert.ok(pageHtml.includes('property="og:image:height" content="630"'));
  const pageDescMatch = pageHtml.match(/<meta name="description" content="([^"]*)"/);
  assert.ok(pageDescMatch && pageDescMatch[1].length <= 160);
});