import crypto from 'crypto';
import { CSRF_COOKIE_NAME, getCsrfCookieOptions } from '../utils/tokenUtils.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const issueCsrfToken = (req, res) => {
  const csrfToken =
    req.cookies?.[CSRF_COOKIE_NAME] || crypto.randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

  return res.status(200).json({
    success: true,
    message: 'CSRF token issued.',
    data: { csrfToken },
    csrfToken,
  });
};

export const verifyCsrfToken = (req, res, next) => {
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
    return next();
  }

  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ') && authHeader.slice(7).trim().length > 0) {
    return next();
  }

  const headerToken =
    req.headers['x-csrf-token'] ||
    req.headers['xsrf-token'] ||
    req.headers['x-xsrf-token'];
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];

  if (!headerToken) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or missing CSRF token.',
      code: 'CSRF_TOKEN_INVALID',
    });
  }

  if (cookieToken) {
    const a = Buffer.from(String(headerToken));
    const b = Buffer.from(String(cookieToken));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or missing CSRF token.',
        code: 'CSRF_TOKEN_INVALID',
      });
    }
  }

  return next();
};

export default verifyCsrfToken;