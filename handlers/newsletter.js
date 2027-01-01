import crypto from 'node:crypto';
import { readStoreAsync, writeStoreAsync } from '../lib/store.js';
import { getClientIp, isSameOrigin, checkRateLimit, newsletterBuckets } from '../lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Blocked by CSRF origin check.' });
  if (req.body?.website) return res.status(200).json({ ok: true });

  const ip = getClientIp(req);
  if (!checkRateLimit(newsletterBuckets, ip, 5, 60 * 1000)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return res.status(422).json({
      error: 'Validation failed',
      errors: [{ path: 'email', label: 'Email', message: 'Enter a valid email address.' }]
    });
  }

  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });

  const d = store.data;
  d.newsletter = Array.isArray(d.newsletter) ? d.newsletter : [];
  if (d.newsletter.some((s) => s.email === email)) {
    return res.status(200).json({ ok: true, alreadySubscribed: true, message: "You're already on the Butcher's Dispatch list." });
  }

  d.newsletter.unshift({
    id: `nl-${crypto.randomUUID().slice(0, 8)}`,
    email,
    createdAt: new Date().toISOString()
  });

  const saved = await writeStoreAsync(d);
  if (!saved.ok) return res.status(500).json({ error: saved.error });

  return res.status(201).json({ ok: true, message: "Subscribed to the Butcher's Dispatch list." });
}
