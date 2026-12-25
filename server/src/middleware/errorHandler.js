import CustomError from '../utils/CustomError.js';
import SystemLog from '../models/SystemLog.js';

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Log all server errors
  if (err.statusCode >= 500) {
    SystemLog.create({
      level: 'error',
      message: err.message || 'Internal Server Error',
      meta: {
        path: req.originalUrl,
        method: req.method,
        stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
      },
    }).catch(() => {});
    console.error('[ERROR]', err.message, err.stack);
  }

  // Handle specific Mongoose errors
  let error = { ...err, message: err.message };

  if (err.name === 'CastError') {
    error = new CustomError(`Invalid ${err.path}: ${err.value}`, 400);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    const value = err.keyValue?.[field];
    error = new CustomError(
      `${field ? `'${field}' with value '${value}'` : 'A record'} already exists.`,
      409
    );
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    error = new CustomError(messages.join('. '), 400);
  }

  if (err.name === 'JsonWebTokenError') {
    error = new CustomError('Invalid token. Please log in again.', 401);
  }

  if (err.name === 'TokenExpiredError') {
    error = new CustomError('Session expired. Please refresh your token.', 401);
  }

  const response = {
    status: error.status || 'error',
    message: process.env.NODE_ENV === 'production' && error.statusCode >= 500 && !error.isOperational
      ? 'Unable to complete this request.' : error.message,
  };

  // Include extra data if present (e.g., requiresOTP)
  if (error.extraData) {
    response.data = error.extraData;
  }

  // Include stack in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(error.statusCode || 500).json(response);
};

export default errorHandler;

export const catchAsync = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
