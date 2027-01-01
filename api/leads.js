import crypto from 'node:crypto';
import { readStore, writeStore, isBusinessClosedNow } from '../lib/store.js';
import { validateLead } from '../lib/rules.js';
import { getClientIp, isSameOrigin, checkRateLimit, leadBuckets } from '../lib/security.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Cross-origin request blocked' });
  if (req.body?.website) return res.status(200).json({ ok: true });

  const ip = getClientIp(req);
  if (!checkRateLimit(leadBuckets, ip, 12, 60 * 1000)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please wait a minute and try again.' });
  }
  const { errors, cleaned } = validateLead(req.body);
  if (errors.length > 0) return res.status(422).json({ error: 'Validation failed', errors });

  const store = readStore();
  if (!store.ok) return res.status(503).json({ error: store.error });

  const existing = store.data.leads.find((l) => l.idempotencyKey === cleaned.idempotencyKey);
  if (existing) return res.status(200).json({ ok: true, id: existing.id, deduplicated: true });

  const isClosed = isBusinessClosedNow(store.data.schedule);
  const record = {
    id: crypto.randomUUID(),
    ...cleaned,
    basket: Array.isArray(req.body?.basket) ? req.body.basket : [],
    totalMinor: Number.isInteger(req.body?.totalMinor) ? req.body.totalMinor : 0,
    status: 'pending',
    notes: '',
    queuedWhileClosed: isClosed,
    read: false,
    createdAt: new Date().toISOString()
  };
  store.data.leads.unshift(record);
  const saved = writeStore(store.data);
  if (!saved.ok) return res.status(500).json({ error: saved.error });

  return res.status(201).json({
    ok: true,
    id: record.id,
    isClosed,
    closedMessage: isClosed ? store.data.schedule.closedOrderMessage : ''
  });
}
