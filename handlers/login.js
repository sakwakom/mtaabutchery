import {
  hasEnvAdminConfig,
  safeEqual,
  hashPassword,
  verifyPassword,
  createSessionToken,
  buildSessionCookie,
  getClientIp,
  isSameOrigin,
  loginFailures
} from '../lib/security.js';
import { readStoreAsync, writeStoreAsync } from '../lib/store.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const store = await readStoreAsync();
    const envConfigured = hasEnvAdminConfig();
    const claimed = Boolean(store.ok && store.data?.adminAuth?.passwordHash);
    return res.status(200).json({
      envConfigured,
      setupRequired: !envConfigured && !claimed,
      adminEmailHint: envConfigured ? '' : (store.ok ? store.data?.adminAuth?.email || '' : '')
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Blocked by CSRF origin check.' });

  const ip = getClientIp(req);
  const now = Date.now();
  const fails = loginFailures.get(ip);
  if (fails && fails.resetAt > now && fails.count >= 5) {
    return res.status(429).json({ error: 'Too many failed attempts. Try again in 15 minutes.' });
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const mode = String(req.body?.mode || 'login');

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) {
    return res.status(422).json({
      error: 'Enter a valid email and password (12+ characters).',
      errors: [
        { path: 'email', label: 'Email', message: 'Enter a valid email address.' },
        { path: 'password', label: 'Password', message: 'Password must be at least 12 characters.' }
      ]
    });
  }

  if (hasEnvAdminConfig()) {
    const envEmail = String(process.env.ADMIN_EMAIL).trim().toLowerCase();
    const envPassword = String(process.env.ADMIN_PASSWORD);
    const ok = safeEqual(email, envEmail) && safeEqual(password, envPassword);
    if (!ok) {
      const nextCount = fails && fails.resetAt > now ? fails.count + 1 : 1;
      loginFailures.set(ip, { count: nextCount, resetAt: now + 15 * 60 * 1000 });
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    loginFailures.delete(ip);
    const token = createSessionToken(envEmail, 'owner');
    res.setHeader('Set-Cookie', buildSessionCookie(token, req));
    return res.status(200).json({ ok: true, email: envEmail, role: 'owner' });
  }

  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });
  const d = store.data;

  // One-time first-run admin setup when env credentials are not yet configured
  if (!d.adminAuth?.passwordHash) {
    if (mode !== 'setup') {
      return res.status(409).json({
        error: 'First-run setup required. Create your owner password to claim the studio.',
        setupRequired: true
      });
    }
    d.adminAuth = {
      email,
      passwordHash: hashPassword(password),
      role: 'owner',
      claimedAt: new Date().toISOString()
    };
    d.users = [{ id: 'usr-owner', email, role: 'owner', status: 'active' }];
    const saved = await writeStoreAsync(d);
    if (!saved.ok) return res.status(500).json({ error: saved.error });
    loginFailures.delete(ip);
    const token = createSessionToken(email, 'owner');
    res.setHeader('Set-Cookie', buildSessionCookie(token, req));
    return res.status(201).json({ ok: true, email, role: 'owner', setupCompleted: true });
  }

  const matches = safeEqual(email, String(d.adminAuth.email || '').toLowerCase()) &&
    verifyPassword(password, d.adminAuth.passwordHash);
  if (!matches) {
    const nextCount = fails && fails.resetAt > now ? fails.count + 1 : 1;
    loginFailures.set(ip, { count: nextCount, resetAt: now + 15 * 60 * 1000 });
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  loginFailures.delete(ip);
  const token = createSessionToken(d.adminAuth.email, d.adminAuth.role || 'owner');
  res.setHeader('Set-Cookie', buildSessionCookie(token, req));
  return res.status(200).json({ ok: true, email: d.adminAuth.email, role: d.adminAuth.role || 'owner' });
}
