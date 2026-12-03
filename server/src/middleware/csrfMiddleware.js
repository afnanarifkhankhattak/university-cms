import crypto from 'crypto';
import { ApiError } from '../utils/ApiError.js';
import { CSRF_COOKIE_NAME, getCsrfCookieOptions } from '../utils/tokenUtils.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const issueCsrfToken = (req, res) => {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
  res.status(200).json({
    success: true,
    message: 'CSRF token issued.',
    data: { csrfToken: token },
  });
};

export const verifyCsrfToken = (req, res, next) => {
  if (!MUTATING_METHODS.has(req.method)) {
    return next();
  }

  // Allow login endpoint so initial sign-in can establish cookie + CSRF token
  if (req.originalUrl.endsWith('/auth/login')) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(
      new ApiError(403, 'Invalid or missing CSRF token.', 'INVALID_CSRF_TOKEN')
    );
  }

  return next();
};