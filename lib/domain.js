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
