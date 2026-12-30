import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const ADMIN_COOKIE = '__Host-wph-admin';
export const randomId = () => randomBytes(24).toString('base64url');
const digest = text => createHash('sha256').update(text).digest();
export const equal = (a, b) => typeof a === 'string' && typeof b === 'string'
  && timingSafeEqual(digest(a), digest(b));
export const mac = (key, text) => createHmac('sha256', key).update(text).digest('base64url');

export function cookie(req, name) {
  const pair = (req.headers.cookie || '').split(';').map(p => p.trim()).find(p => p.startsWith(name + '='));
  return pair?.slice(name.length + 1) || '';
}

export function setCookie(res, name, value, seconds, sameSite = 'Strict') {
  const item = `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=${seconds}`;
  res.appendHeader('Set-Cookie', item);
}

export function adminCookie(password, now) {
  const value = `${now + 6 * 3600000}.${randomId()}`;
  return `${value}.${mac(password, 'admin:' + value)}`;
}

export function authenticated(req, password, now) {
  if (!password) return false;
  const parts = cookie(req, ADMIN_COOKIE).split('.');
  if (parts.length !== 3 || !(Number(parts[0]) > now)) return false;
  return equal(parts[2], mac(password, `admin:${parts[0]}.${parts[1]}`));
}

export function sameOrigin(req, site) {
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = req.headers.origin;
  if (!origin) return false;
  const host = req.headers.host;
  return origin === site || origin === 'https://' + host ||
    (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) && origin === 'http://' + host);
}

// Never log an address. Use only a short-lived, keyed digest for throttling.
export function throttleKey(req, secret, scope) {
  const address = process.env.VERCEL
    ? (req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0]
    : req.socket.remoteAddress;
  return mac(secret, scope + ':' + address);
}

export function makeLimiter() {
  const attempts = new Map();
  return (key, now, limit, interval) => {
    let entry = attempts.get(key);
    if (!entry || entry.until <= now) {
      if (attempts.size > 10000) {
        for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k);
        if (attempts.size > 10000) return false;
      }
      entry = { used: 0, until: now + interval };
      attempts.set(key, entry);
    }
    entry.used++;
    return entry.used <= limit;
  };
}

export function headers(res, nonce, isCheck) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', isCheck ? 'no-referrer' : 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()');
  res.setHeader('Content-Security-Policy', [
    "default-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "object-src 'none'",
    "font-src 'self'", "img-src 'self' data: blob:", "style-src 'self'", `script-src 'nonce-${nonce}'`,
    isCheck ? "connect-src 'none'" : "connect-src 'self'",
    isCheck ? "form-action 'none'" : "form-action 'self'",
  ].join('; '));
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function readFields(req) {
  const type = req.headers['content-type']?.split(';')[0].trim().toLowerCase();
  if (type !== 'application/x-www-form-urlencoded') throw new HttpError(415, 'Use the form on this site.');
  if (Number(req.headers['content-length']) > 8192) throw new HttpError(413, 'The form is too large.');
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 8192) throw new HttpError(413, 'The form is too large.');
    chunks.push(chunk);
  }
  // Some Node hosts have already parsed a form before the handler receives it.
  if (!length && req.body) {
    const parsed = req.body;
    if (typeof parsed === 'object' && !Buffer.isBuffer(parsed)) {
      const entries = Object.entries(parsed);
      if (!entries.every(([, value]) => typeof value === 'string'))
        throw new HttpError(400, 'Check the form fields.');
      if (Buffer.byteLength(JSON.stringify(parsed)) > 8192) throw new HttpError(413, 'The form is too large.');
      return Object.fromEntries(entries);
    }
    if (Buffer.byteLength(parsed) > 8192) throw new HttpError(413, 'The form is too large.');
    return Object.fromEntries(new URLSearchParams(String(parsed)));
  }
  return Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString('utf8')));
}
