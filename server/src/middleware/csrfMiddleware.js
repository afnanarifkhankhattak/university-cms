import crypto from 'crypto';

const CSRF_COOKIE_NAME = 'csrfToken';
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const getCsrfCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: false,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
};

export const createCsrfToken = () => crypto.randomBytes(32).toString('hex');

export const setCsrfTokenCookie = (req, res) => {
  const token = req.cookies?.[CSRF_COOKIE_NAME] || createCsrfToken();
  res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
  return token;
};

export const issueCsrfToken = (req, res) => {
  const csrfToken = setCsrfTokenCookie(req, res);
  return res.status(200).json({
    success: true,
    message: 'CSRF token issued',
    data: { csrfToken },
    csrfToken,
  });
};

export const getCsrfTokenController = issueCsrfToken;

export const verifyCsrfToken = (req, res, next) => {
  const method = req.method.toUpperCase();
  if (!MUTATING_METHODS.has(method)) {
    return next();
  }

  // Allow authenticated requests carrying an explicit Bearer token in Authorization header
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

export const csrfProtection = verifyCsrfToken;

export default verifyCsrfToken;