import { env } from './env.js';

const normalizeOrigin = (url = '') => url.trim().replace(/\/+$/, '');

export const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (health checks, curl, PowerShell)
    if (!origin) return callback(null, true);

    const normalizedOrigin = normalizeOrigin(origin);
    const configuredOrigins = (env.clientUrl || '')
      .split(',')
      .map(normalizeOrigin)
      .filter(Boolean);

    const defaultOrigins = [
      'https://university-cms-g9sj.vercel.app',
      'https://university-cms-ci5m.vercel.app',
      'http://localhost:5173',
      'http://localhost:3000',
    ];

    const allowedOrigins = new Set([...configuredOrigins, ...defaultOrigins]);

    if (allowedOrigins.has(normalizedOrigin)) {
      return callback(null, true);
    }

    // Allow Vercel deployment URLs (*.vercel.app) over HTTPS
    if (/^https:\/\/[a-z0-9-]+(-[a-z0-9-]+)*\.vercel\.app$/i.test(normalizedOrigin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked request from unauthorized origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
};