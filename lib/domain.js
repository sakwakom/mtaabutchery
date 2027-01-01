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

export function getScheduleStatus(schedule, now = new Date()) {
  const safeDate = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const requestedTz = schedule?.timezone || 'Africa/Nairobi';
  let tz = requestedTz;
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  } catch {
    tz = 'Africa/Nairobi';
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  const parts = formatter.formatToParts(safeDate);
  const weekday = (parts.find((p) => p.type === 'weekday')?.value || 'mon').toLowerCase().slice(0, 3);
  const hh = parts.find((p) => p.type === 'hour')?.value || '00';
  const mm = parts.find((p) => p.type === 'minute')?.value || '00';
  const dayCfg = schedule?.hours?.[weekday] || { closed: false, open: '08:00', close: '19:00' };
  const curMin = Number(hh) * 60 + Number(mm);
  const openMin = toMinutes(dayCfg.open);
  const closeMin = toMinutes(dayCfg.close);
  const withinHours = openMin !== null && closeMin !== null ? (curMin >= openMin && curMin <= closeMin) : true;
  const isClosedToday = Boolean(dayCfg.closed) || !withinHours;
  return { isClosedToday, day: weekday, localTime: `${hh}:${mm}`, timezone: tz, todayHours: dayCfg };
}

export function isBusinessClosedNow(schedule, now = new Date()) {
  return getScheduleStatus(schedule, now).isClosedToday;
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
  const words = (Array.isArray(blocks) ? blocks : []).reduce((acc, b) => {
    const str = Array.isArray(b?.items) ? b.items.join(' ') : String(b?.text || '');
    const count = str.trim() ? str.trim().split(/\s+/).length : 0;
    return acc + count;
  }, 0);
  return Math.max(1, Math.ceil(words / 200));
}

