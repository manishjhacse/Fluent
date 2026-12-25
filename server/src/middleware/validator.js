import mongoose from 'mongoose';
import CustomError from '../utils/CustomError.js';

// Helper to sanitize text (basic XSS defense)
export const sanitizeInput = (val) => {
  if (typeof val !== 'string') return val;
  return val.replace(/<[^>]*>/g, '').trim();
};

export const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName] || req.body[paramName];
    if (typeof id !== 'string' || !mongoose.isObjectIdOrHexString(id)) {
      return next(new CustomError(`Invalid resource identifier format for field ${paramName}`, 400));
    }
    next();
  };
};

export const validateRegister = (req, res, next) => {
  let { name, email, password } = req.body;
  
  if (![name, email, password].every(value => typeof value === 'string' && value.trim() && value.length <= 254)) {
    return next(new CustomError('Name, email and password are required fields', 400));
  }
  
  // Basic email match check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return next(new CustomError('Please specify a valid email address format', 400));
  }
  
  if (password.length < 6) {
    return next(new CustomError('Password must contain at least 6 characters', 400));
  }
  
  // Sanitize
  req.body.name = sanitizeInput(name);
  req.body.email = email.toLowerCase().trim();
  next();
};

export const validateInterviewSetup = (req, res, next) => {
  let { role, experienceLevel, difficulty, type } = req.body;
  
  if (![role, experienceLevel, difficulty, type].every(value => typeof value === 'string' && value.trim() && value.length <= 150)) {
    return next(new CustomError('role, experienceLevel, difficulty and type parameters are required', 400));
  }
  
  // Sanitization
  req.body.role = sanitizeInput(role);
  req.body.experienceLevel = sanitizeInput(experienceLevel);
  req.body.difficulty = sanitizeInput(difficulty);
  req.body.type = sanitizeInput(type);
  
  next();
};
