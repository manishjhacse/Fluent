import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  register,
  verifyOTP,
  resendOTP,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRegister } from '../middleware/validator.js';

const router = express.Router();

// ─── Rate Limiters ────────────────────────────────────────────────────────────

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { status: 'fail', message: 'Too many login attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { status: 'fail', message: 'Too many OTP requests. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use((req, res, next) => {
  const body = req.body || {};
  for (const field of ['email', 'name', 'password', 'currentPassword', 'newPassword', 'otp', 'type']) {
    if (field in body && (typeof body[field] !== 'string' || body[field].length > 512)) {
      return res.status(400).json({ status: 'fail', message: 'Invalid account details.' });
    }
  }
  next();
});

// ─── Public Routes ────────────────────────────────────────────────────────────

router.post('/register', otpLimiter, validateRegister, register);
router.post('/verify-otp', otpLimiter, verifyOTP);
router.post('/resend-otp', otpLimiter, resendOTP);
router.post('/login', authLimiter, login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/forgot-password', otpLimiter, forgotPassword);
router.post('/reset-password', otpLimiter, resetPassword);

// ─── Protected Routes ─────────────────────────────────────────────────────────

router.use(protect);
router.get('/me', getMe);
router.patch('/profile', updateProfile);
router.post('/change-password', changePassword);

export default router;
