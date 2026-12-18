import { validationResult } from 'express-validator';
import { AppError } from './errorHandler.js';

export function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return next(
      new AppError(
        result.array()[0]?.msg || 'Validation failed',
        400,
        result.array().map((e) => ({ field: e.path, message: e.msg }))
      )
    );
  }
  return next();
}
