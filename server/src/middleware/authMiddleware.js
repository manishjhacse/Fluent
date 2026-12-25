import jwt from 'jsonwebtoken';
import { catchAsync } from './errorHandler.js';
import CustomError from '../utils/CustomError.js';
import User from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET;

export const protect = catchAsync(async (req, res, next) => {
  let token;

  // Only accept Bearer token from Authorization header
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new CustomError('Authentication required. Please log in.', 401));
  }

  // Verify token
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new CustomError('Session expired. Please refresh your token.', 401));
    }
    return next(new CustomError('Invalid authentication token. Please log in again.', 401));
  }

  // Find user
  const currentUser = await User.findById(decoded.id);
  if (!currentUser) {
    return next(new CustomError('The account belonging to this token no longer exists.', 401));
  }

  // Check if account is active
  if (!currentUser.isActive) {
    return next(new CustomError('Your account has been suspended. Contact support for help.', 403));
  }

  // Check email verification
  if (!currentUser.isEmailVerified) {
    return next(new CustomError('Please verify your email before accessing this resource.', 403));
  }

  // Check if password was changed after token was issued
  if (currentUser.changedPasswordAfter(decoded.iat)) {
    return next(new CustomError('Password was recently changed. Please log in again.', 401));
  }

  req.user = currentUser;
  next();
});

export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new CustomError('You do not have permission to perform this action.', 403));
    }
    next();
  };
};
