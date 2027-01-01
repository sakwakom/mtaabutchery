import crypto from 'node:crypto';
import { readStoreAsync, writeStoreAsync, isBusinessClosedNow } from '../lib/store.js';
import { validateLead, computeOrderTotals, buildOrderLinks } from '../lib/rules.js';
import { getClientIp, isSameOrigin, checkRateLimit, leadBuckets } from '../lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Blocked by CSRF origin check.' });
  if (req.body?.website) return res.status(200).json({ ok: true });

  const ip = getClientIp(req);
  if (!checkRateLimit(leadBuckets, ip, 12, 60 * 1000)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please wait a minute and try again.' });
  }

  const { errors, cleaned } = validateLead(req.body);
  if (errors.length > 0) return res.status(422).json({ error: 'Validation failed', errors });

  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });

  const d = store.data;
  const existing = d.leads.find((l) => l.idempotencyKey === cleaned.idempotencyKey);
  if (existing) {
    const links = buildOrderLinks(existing, d.settings, d.branding?.siteName || 'MtaaButchery');
    return res.status(200).json({
      ok: true,
      id: existing.id,
      reference: existing.reference || `MB-${String(existing.id).slice(0, 6).toUpperCase()}`,
      deduplicated: true,
      order: existing,
      ...links
    });
  }

  const commerceEnabled = d.settings?.commerceEnabled !== false;
  const basketCatalog = [
    ...(d.products || []).filter((p) => !p.archived),
    ...(d.offerPackages || [])
      .filter((pkg) => pkg.active !== false)
      .map((pkg) => ({
        id: pkg.id,
        name: pkg.name,
        unit: 'package',
        priceMinor: pkg.priceMinor,
        onOffer: false,
        offerPriceMinor: null
      }))
  ];
  if (commerceEnabled && Array.isArray(req.body?.basket)) {
    const validIds = new Set(basketCatalog.map((p) => String(p.id)));
    const unavailable = [];
    for (const item of req.body.basket) {
      const bid = String(item?.id || '');
      if (bid && !bid.startsWith('custom-') && !bid.startsWith('bundle-') && !validIds.has(bid)) {
        unavailable.push(item?.name || bid);
      }
    }
    if (unavailable.length > 0) {
      return res.status(409).json({
        error: `Some items are no longer available: ${unavailable.join(', ')}. Please update your basket and try again.`,
        unavailable
      });
    }
  }
  const computed = commerceEnabled
    ? computeOrderTotals(req.body?.basket, basketCatalog)
    : { items: [], currency: 'KES', subtotalMinor: 0, deliveryMinor: 0, totalMinor: 0 };

  const id = crypto.randomUUID();
  const reference = `MB-${id.slice(0, 6).toUpperCase()}`;
  const isClosed = isBusinessClosedNow(d.schedule);
  const record = {
    id,
    reference,
    ...cleaned,
    basket: computed.items,
    currency: computed.currency,
    subtotalMinor: computed.subtotalMinor,
    deliveryMinor: computed.deliveryMinor,
    totalMinor: computed.totalMinor,
    status: 'pending',
    notes: '',
    queuedWhileClosed: isClosed,
    read: false,
    isRead: false,
    createdAt: new Date().toISOString()
  };

  d.leads.unshift(record);
  const saved = await writeStoreAsync(d);
  if (!saved.ok) return res.status(500).json({ error: saved.error });

  const links = buildOrderLinks(record, d.settings, d.branding?.siteName || 'MtaaButchery');
  return res.status(201).json({
    ok: true,
    id: record.id,
    reference: record.reference,
    currency: record.currency,
    subtotalMinor: record.subtotalMinor,
    deliveryMinor: record.deliveryMinor,
    totalMinor: record.totalMinor,
    isClosed,
    closedMessage: isClosed ? d.schedule.closedOrderMessage : '',
    order: record,
    ...links
  });
}
