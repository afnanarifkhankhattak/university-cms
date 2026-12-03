import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'cms_auth_token';
export const CSRF_COOKIE_NAME = 'cms_csrf_token';

export const signAuthToken = (payload) =>
  jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

export const verifyAuthToken = (token) => jwt.verify(token, env.jwtSecret);

export const getAuthCookieOptions = () => {
  const isProduction = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
};

export const getCsrfCookieOptions = () => {
  const isProduction = env.nodeEnv === 'production';
  return {
    httpOnly: false, // Intentional: client reads token and echoes it in X-CSRF-Token header
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
};