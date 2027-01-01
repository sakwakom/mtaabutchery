import {
  requireEnv, safeEqual, createSessionToken, getClientIp, isSameOrigin, loginFailures
} from '../lib/security.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Cross-origin request blocked' });

  const ip = getClientIp(req);
  const now = Date.now();
  const fails = loginFailures.get(ip);
  if (fails && fails.resetAt > now && fails.count >= 5) {
    return res.status(429).json({ error: 'Too many failed attempts. Try again in 15 minutes.' });
  }

  let env;
  try {
    env = requireEnv();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }

  const { email, password } = req.body || {};
  const ok = safeEqual(email || '', env.email) && safeEqual(password || '', env.password);

  if (!ok) {
    const nextCount = fails && fails.resetAt > now ? fails.count + 1 : 1;
    loginFailures.set(ip, { count: nextCount, resetAt: now + 15 * 60 * 1000 });
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  loginFailures.delete(ip);
  const token = createSessionToken(env.email, env.secret);
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `mtaa_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure}`);
  return res.status(200).json({ ok: true, email: env.email });
}
