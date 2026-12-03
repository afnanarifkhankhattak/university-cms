import { ApiError } from '../utils/ApiError.js';

export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    return next(
      new ApiError(400, 'Validation failed. Please check your input.', 'VALIDATION_ERROR', formattedErrors)
    );
  }
  req.body = result.data;
  return next();
};