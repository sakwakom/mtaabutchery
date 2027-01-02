export function relLum(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return 0;
  const v = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}

export function contrastRatio(a, b) {
  const l1 = Math.max(relLum(a), relLum(b));
  const l2 = Math.min(relLum(a), relLum(b));
  return (l1 + 0.05) / (l2 + 0.05);
}

export function toMinutes(hhmm) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(hhmm || ''));
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function nonNilArray(value) {
  return Array.isArray(value) ? value : [];
}

export function normalizePhone(raw, defaultCc = '254') {
  const s = String(raw || '').trim();
  if (!s || s.includes('@')) return '';
  let digits = s.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length >= 9 && digits.length <= 10) {
    digits = `${defaultCc}${digits.slice(1)}`;
  } else if (defaultCc === '254' && (digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) {
    digits = `${defaultCc}${digits}`;
  }
  if (digits.length < 9 || digits.length > 15) return '';
  return digits;
}

export function normalizeCustomerKey(contact, defaultCc = '254') {
  const s = String(contact || '').trim();
  if (!s) return '';
  if (s.includes('@')) return s.toLowerCase();
  const phone = normalizePhone(s, defaultCc);
  return phone || s.toLowerCase().replace(/\s+/g, '');
}

const SOCIAL_LABELS = {
  social_facebook: 'FB',
  social_instagram: 'IG',
  social_x: 'X',
  social_twitter: 'X',
  social_linkedin: 'IN',
  social_youtube: 'YT',
  social_tiktok: 'TT',
  social_whatsapp: 'WA'
};

export function isSocialKey(key) {
  const s = String(key || '').toLowerCase();
  return s.length > 7 && s.startsWith('social_');
}

export function socialShort(key) {
  if (!isSocialKey(key)) return '';
  const s = String(key).toLowerCase();
  if (SOCIAL_LABELS[s]) return SOCIAL_LABELS[s];
  const rest = s.slice(7).replace(/[^a-z0-9]/g, '');
  return rest ? rest.slice(0, 2).toUpperCase() : 'SC';
}

export function heroSplit(headline) {
  const clean = String(headline || '').trim().replace(/\s+/g, ' ');
  if (!clean) return { lead: '', rest: '' };
  const parts = clean.split(' ');
  if (parts.length <= 2) return { lead: clean, rest: '' };
  return { lead: parts.slice(0, 2).join(' '), rest: parts.slice(2).join(' ') };
}

export function shortRange(rangeHeader, totalBytes, mimeType = '') {
  if (!String(mimeType || '').toLowerCase().startsWith('video/')) return null;
  const total = Number(totalBytes);
  if (!Number.isSafeInteger(total) || total <= 0) return null;
  const m = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHeader || '').trim());
  if (!m) return null;
  let start = m[1] === '' ? null : Number(m[1]);
  let end = m[2] === '' ? null : Number(m[2]);
  if (start === null && end === null) return null;
  if (start === null) {
    const suffix = end;
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null;
    start = Math.max(0, total - suffix);
    end = total - 1;
  } else {
    if (end === null || end >= total) end = total - 1;
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= total) {
    return null;
  }
  return { start, end, length: end - start + 1 };
}

function getLocalParts(tz, safeDate) {
  let activeTz = tz || 'Africa/Nairobi';
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: activeTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  } catch {
    activeTz = 'Africa/Nairobi';
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: activeTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }
  const parts = formatter.formatToParts(safeDate);
  const pick = (type, fb = '') => parts.find((p) => p.type === type)?.value || fb;
  const weekday = pick('weekday', 'mon').toLowerCase().slice(0, 3);
  const year = pick('year', '2026');
  const month = pick('month', '01');
  const day = pick('day', '01');
  const rawHour = pick('hour', '00');
  const hh = rawHour === '24' ? '00' : rawHour;
  const mm = pick('minute', '00');
  return { tz: activeTz, weekday, localDate: `${year}-${month}-${day}`, hh, mm };
}

export function isHolidayClosedNow(holidays = [], schedule = {}, now = new Date()) {
  const list = nonNilArray(holidays);
  if (!list.length) return { isHolidayClosed: false, holiday: null };
  const safeDate = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const { localDate } = getLocalParts(schedule?.timezone, safeDate);
  const match = list.find((h) => h && String(h.date || h.holidayDate || '').slice(0, 10) === localDate);
  return { isHolidayClosed: Boolean(match), holiday: match || null };
}

export function getScheduleStatus(schedule, now = new Date(), holidays = []) {
  const safeDate = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const { tz, weekday, localDate, hh, mm } = getLocalParts(schedule?.timezone, safeDate);
  const dayCfg = schedule?.hours?.[weekday] || { closed: false, open: '08:00', close: '19:00' };
  const curMin = Number(hh) * 60 + Number(mm);
  const openMin = toMinutes(dayCfg.open);
  const closeMin = toMinutes(dayCfg.close);
  const withinHours = openMin !== null && closeMin !== null ? (curMin >= openMin && curMin <= closeMin) : true;
  const holidayCheck = isHolidayClosedNow(holidays, { timezone: tz }, safeDate);
  const isClosedToday = holidayCheck.isHolidayClosed || Boolean(dayCfg.closed) || !withinHours;
  return {
    isClosedToday,
    isHolidayClosed: holidayCheck.isHolidayClosed,
    holiday: holidayCheck.holiday,
    localDate,
    day: weekday,
    localTime: `${hh}:${mm}`,
    timezone: tz,
    todayHours: dayCfg
  };
}

export function isBusinessClosedNow(schedule, now = new Date(), holidays = []) {
  return getScheduleStatus(schedule, now, holidays).isClosedToday;
}

export function isOfferActiveNow(item, nowMs = Date.now()) {
  if (!item || item.active === false || item.archived) return false;
  const startRaw = item.startsAt || item.starts_at || '';
  const endRaw = item.endsAt || item.ends_at || '';
  if (startRaw) {
    const startMs = Date.parse(startRaw);
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (endRaw) {
    const endMs = Date.parse(endRaw);
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

export function isCategoryVisible(category, products = [], nowMs = Date.now()) {
  if (!category || category.archived) return false;
  if (!category.promoOnly && !category.promo_only) return true;
  return nonNilArray(products).some((p) => {
    if (!p || p.archived || p.categoryId !== category.id) return false;
    return isOfferActiveNow({ active: true, archived: p.archived, startsAt: p.startsAt, endsAt: p.endsAt }, nowMs);
  });
}

export function groupProductVariants(products = []) {
  const list = nonNilArray(products).filter((p) => p && !p.archived);
  const cards = [];
  const groupIndex = new Map();

  for (const prod of list) {
    const gKey = String(prod.groupKey || prod.group_key || '').trim();
    if (!gKey) {
      cards.push({ ...prod, variants: [prod] });
      continue;
    }
    const composite = `${prod.categoryId || 'default'}::${gKey.toLowerCase()}`;
    if (groupIndex.has(composite)) {
      cards[groupIndex.get(composite)].variants.push(prod);
    } else {
      groupIndex.set(composite, cards.length);
      cards.push({ ...prod, groupKey: gKey, variants: [prod] });
    }
  }
  return cards;
}

function editDistanceAtMostOne(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let diffs = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i += 1; j += 1; continue; }
    diffs += 1;
    if (diffs > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else { i += 1; j += 1; }
  }
  if (i < a.length || j < b.length) diffs += 1;
  return diffs <= 1;
}

export function fuzzyScore(item, rawQuery, categoryName = '') {
  const q = String(rawQuery || '').toLowerCase().trim();
  if (!q) return 1;
  const tokens = q.split(/\s+/).filter(Boolean);
  const name = String(item?.name || '').toLowerCase();
  const desc = String(item?.description || '').toLowerCase();
  const tag = String(item?.tag || '').toLowerCase();
  const variant = String(item?.variantLabel || item?.variant_label || '').toLowerCase();
  const cat = String(categoryName || '').toLowerCase();
  const hay = `${name} ${variant} ${tag} ${cat} ${desc}`;
  const words = hay.split(/[^a-z0-9]+/).filter(Boolean);

  let score = 0;
  for (const tok of tokens) {
    if (name === tok) score += 120;
    else if (name.includes(tok)) score += 60;
    else if (cat.includes(tok) || tag.includes(tok) || variant.includes(tok)) score += 35;
    else if (desc.includes(tok)) score += 18;
    else if (tok.length >= 3 && words.some((w) => editDistanceAtMostOne(w, tok))) score += 12;
    else return 0;
  }
  return score;
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function checkBranchDelivery(branch, pin) {
  if (!branch || branch.active === false) {
    return { allowed: false, reason: 'Branch is not active.' };
  }
  const bLat = Number(branch.lat);
  const bLng = Number(branch.lng);
  const radius = Number(branch.radiusKm ?? branch.radius_km);
  if (!Number.isFinite(bLat) || !Number.isFinite(bLng) || !Number.isFinite(radius) || radius <= 0) {
    return { allowed: false, reason: 'Branch delivery coordinates are not configured yet.' };
  }
  const pLat = Number(pin?.lat);
  const pLng = Number(pin?.lng);
  if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) {
    return { allowed: false, reason: 'Provide valid delivery pin coordinates.' };
  }
  const distanceKm = Number(haversineKm(bLat, bLng, pLat, pLng).toFixed(2));
  if (distanceKm > radius) {
    return { allowed: false, distanceKm, radiusKm: radius, reason: `Pin is ${distanceKm} km away (outside ${radius} km radius).` };
  }
  return { allowed: true, distanceKm, radiusKm: radius, reason: 'Within delivery radius.' };
}

export function isWholeSegmentRoute(pathname, segment) {
  const clean = String(pathname || '').replace(/\/+$/, '') || '/';
  const base = String(segment || '').replace(/\/+$/, '');
  return clean === base || clean.startsWith(`${base}/`);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(raw, fallback = '#') {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  if (s.startsWith('#')) return s;
  try {
    const u = new URL(s);
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol)) return u.href;
  } catch {
    return fallback;
  }
  return fallback;
}

export function escapeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

export function renderInlineMarkdownSafe(text) {
  const escaped = escapeHtml(text);
  const withLinks = escaped.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, url) => {
    const href = safeUrl(url, '');
    if (!href) return label;
    const isExt = /^https?:\/\//i.test(href);
    return `<a href="${escapeHtml(href)}"${isExt ? ' target="_blank" rel="noopener noreferrer"' : ''} class="text-link">${label}</a>`;
  });
  return withLinks.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

export function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

export function isPostPublic(post, nowMs = Date.now()) {
  if (!post || post.archived) return false;
  if (post.status !== 'published' && post.status !== 'scheduled') return false;
  const ts = Date.parse(post.publishAt || '');
  if (Number.isNaN(ts)) return post.status === 'published';
  return ts <= nowMs;
}

export function readingTimeMinutes(blocks = []) {
  const words = nonNilArray(blocks).reduce((acc, b) => {
    const str = Array.isArray(b?.items) ? b.items.join(' ') : String(b?.text || '');
    const count = str.trim() ? str.trim().split(/\s+/).length : 0;
    return acc + count;
  }, 0);
  return Math.max(1, Math.ceil(words / 200));
}
