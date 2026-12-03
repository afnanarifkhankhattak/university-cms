import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
};

export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.isOperational
    ? err.message
    : 'An unexpected server error occurred. Please try again later.';

  if (env.nodeEnv === 'development') {
    console.error(`[ERROR ${statusCode}]`, err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    code,
    ...(err.errors?.length ? { errors: err.errors } : {}),
    ...(env.nodeEnv === 'development' && !err.isOperational ? { debug: err.message } : {}),
  });
};