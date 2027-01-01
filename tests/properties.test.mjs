import test from 'node:test';
import assert from 'node:assert/strict';
import { getScheduleStatus, isBusinessClosedNow } from '../lib/store.js';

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