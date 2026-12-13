import { createHmac, timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';

/**
 * Optional front door. When ACCESS_CODE is set, visitors must enter it once;
 * the server then keeps a signed cookie. When ACCESS_CODE is empty (default)
 * nothing changes and the site stays open.
 */

export const ACCESS_COOKIE = 'aura_access';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const sign = () => createHmac('sha256', `aura:${config.accessCode}`).update('aura-access-v1').digest('hex');

export const accessRequired = () => Boolean(config.accessCode);

export function parseCookies(header = '') {
  return header.split(';').reduce((all, part) => {
    const index = part.indexOf('=');
    if (index === -1) return all;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (name) all[name] = decodeURIComponent(value);
    return all;
  }, {});
}

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
};

export function isAuthorized(req) {
  if (!accessRequired()) return true;
  const cookies = parseCookies(req.headers?.cookie || '');
  const token = cookies[ACCESS_COOKIE];
  return Boolean(token) && safeEqual(token, sign());
}

export function checkCode(candidate) {
  return accessRequired() && safeEqual(candidate || '', config.accessCode);
}

export function grantCookie(res) {
  const secure = process.env.NODE_ENV === 'production' || process.env.VERCEL ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${ACCESS_COOKIE}=${sign()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}${secure}`);
}

/** Blocks the AI routes when a code is required and the visitor has not entered it. */
export function requireAccess(req, res, next) {
  if (isAuthorized(req)) return next();
  return res.status(401).json({
    error: {
      code: 'access_required',
      message: 'هذا الموقع محمي بكود دخول. / This site needs an access code.',
    },
  });
}
