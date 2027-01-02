import crypto from 'node:crypto';

const loginFailures = new Map();
const leadBuckets = new Map();
const newsletterBuckets = new Map();
const revokedNonces = new Map();
const ephemeralSessionSecret = crypto.randomBytes(32).toString('hex');

function pruneRevoked() {
  const now = Date.now();
  for (const [k, exp] of revokedNonces.entries()) {
    if (exp <= now) revokedNonces.delete(k);
  }
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

export function revokeSessionCookie(req) {
  pruneRevoked();
  const parsed = verifySessionCookie(req);
  if (parsed && parsed.nonce) {
    revokedNonces.set(parsed.nonce, Number(parsed.exp) || (Date.now() + 8 * 60 * 60 * 1000));
  }
  return parsed;
}

export function getClientIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const cf = req.headers['cf-connecting-ip'];
    if (typeof cf === 'string' && cf.trim()) return cf.trim();
    const vercel = req.headers['x-vercel-forwarded-for'];
    if (typeof vercel === 'string' && vercel.trim()) return vercel.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function hasEnvAdminConfig() {
  const email = String(process.env.ADMIN_EMAIL || '').trim();
  const password = String(process.env.ADMIN_PASSWORD || '');
  return Boolean(email && password && password.length >= 12);
}

export function getSessionSecret() {
  const envSecret = String(process.env.SESSION_SECRET || '').trim();
  return envSecret || ephemeralSessionSecret;
}

export function requireEnv() {
  const email = String(process.env.ADMIN_EMAIL || '').trim();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const secret = String(process.env.SESSION_SECRET || '').trim();
  if (!email || !password || password.length < 12 || !secret) {
    throw new Error('Missing ADMIN_EMAIL, ADMIN_PASSWORD (12+ chars), or SESSION_SECRET env vars.');
  }
  return { email, password, secret };
}

export function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string' || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createSessionToken(email, role = 'owner', secret = getSessionSecret()) {
  const exp = Date.now() + 8 * 60 * 60 * 1000;
  const nonce = crypto.randomBytes(24).toString('hex');
  const payload = Buffer.from(JSON.stringify({ email, role, exp, nonce })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionCookie(req) {
  pruneRevoked();
  const secret = getSessionSecret();
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/(?:^|;\s*)mtaa_session=([^;]+)/);
  if (!match) return null;
  const token = match[1];
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!safeEqual(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Date.now() || !parsed.email) return null;
    if (parsed.nonce && revokedNonces.has(parsed.nonce)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isHttpsRequest(req) {
  if (process.env.NODE_ENV === 'production') return true;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  if (proto === 'https') return true;
  const origin = String(req.headers.origin || '').toLowerCase();
  return origin.startsWith('https://');
}

export function buildSessionCookie(token, req) {
  if (isHttpsRequest(req)) {
    return `mtaa_session=${token}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=28800`;
  }
  return `mtaa_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`;
}

export function clearSessionCookie(req) {
  if (isHttpsRequest(req)) {
    return 'mtaa_session=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0';
  }
  return 'mtaa_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0';
}

export function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!expectedHost) return false;
  try {
    return new URL(origin).host === expectedHost;
  } catch {
    return false;
  }
}

export function checkRateLimit(map, ip, max, windowMs) {
  const now = Date.now();
  const entry = map.get(ip);
  if (!entry || entry.resetAt < now) {
    map.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count += 1;
  return true;
}

const RBAC_MATRIX = {
  owner: new Set(['*']),
  manager: new Set([
    'content:read', 'content:write', 'media:upload', 'media:delete',
    'leads:read', 'leads:write', 'leads:delete', 'theme:write',
    'offers:write', 'wording:write', 'branches:write', 'holidays:write',
    'settings:write', 'flags:write'
  ]),
  editor: new Set([
    'content:read', 'content:write', 'media:upload',
    'leads:read', 'leads:write', 'offers:write', 'wording:write'
  ]),
  viewer: new Set(['content:read', 'leads:read']),
  public: new Set([])
};

export function allowed(role, action) {
  const r = String(role || 'public').toLowerCase();
  const a = String(action || '').toLowerCase();
  const set = RBAC_MATRIX[r];
  if (!set || !a) return false;
  return set.has('*') || set.has(a);
}

export { loginFailures, leadBuckets, newsletterBuckets, RBAC_MATRIX };
