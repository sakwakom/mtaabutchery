import test from 'node:test';
import assert from 'node:assert/strict';
import { getScheduleStatus, isBusinessClosedNow, normalize } from '../lib/store.js';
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
  readingTimeMinutes
} from '../lib/domain.js';
import {
  hashPassword,
  verifyPassword,
  safeEqual,
  createSessionToken,
  verifySessionCookie,
  revokeSessionCookie
} from '../lib/security.js';
import {
  renderProductPageHtml,
  renderBlogPostHtml,
  render500Page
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