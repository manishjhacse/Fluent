import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import Subscription from '../models/Subscription.js';
import Analytics from '../models/Analytics.js';
import Profile from '../models/Profile.js';
import Skill from '../models/Skill.js';
import AdminSettings from '../models/AdminSettings.js';
import { calculateCompletion } from '../services/ResumeService.js';
import CustomError from '../utils/CustomError.js';
import { catchAsync } from '../middleware/errorHandler.js';
import {
  sendWelcomeEmail,
  sendOTPEmail,
  sendPasswordChangedEmail,
} from '../utils/emailService.js';

// ─── Token Helpers ───────────────────────────────────────────────────────────

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;

const signAccessToken = (id) =>
  jwt.sign({ id }, JWT_SECRET, { expiresIn: '15m' });

const tokenDigest = token => crypto.createHash('sha256').update(token).digest('hex');
const signRefreshToken = (id) =>
  jwt.sign({ id, jti: crypto.randomUUID() }, JWT_REFRESH_SECRET, { expiresIn: '365d' });

// ─── OTP Helper ──────────────────────────────────────────────────────────────

const generateOTP = () => {
  // 6-digit numeric OTP
  return String(crypto.randomInt(100000, 1000000));
};

// ─── Cookie + Token Response ─────────────────────────────────────────────────

const sendTokenResponse = async (user, statusCode, res) => {
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);

  // Store hashed refresh token in DB
  await User.findByIdAndUpdate(user._id, { refreshToken: tokenDigest(refreshToken) });

  const isProduction = process.env.NODE_ENV === 'production';
  const cookieOptions = {
    expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 365 days / 1 year
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/',
  };

  res.cookie('refreshToken', refreshToken, cookieOptions);

  // Fetch subscription info
  const subscription = await Subscription.findOne({ userId: user._id });

  res.status(statusCode).json({
    status: 'success',
    accessToken,
    data: {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        onboardingCompleted: user.onboardingCompleted,
        preferredLanguage: user.preferredLanguage || 'English',
        createdAt: user.createdAt,
      },
      subscription: subscription || null,
    },
  });
};

// ─── REGISTER ────────────────────────────────────────────────────────────────

export const register = catchAsync(async (req, res, next) => {
  const { name, email, password } = req.body;

  const settings = await AdminSettings.findOne({ key: 'system_config' });
  if (settings?.featureFlags?.enablePublicRegistration === false) {
    return next(new CustomError('Public registration is currently disabled by administrator.', 403));
  }

  // 1) Check if user already exists
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.isEmailVerified) {
      return next(new CustomError('An account with this email already exists. Please log in.', 409));
    }
    // Account exists but unverified — resend OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    await User.findByIdAndUpdate(existing._id, {
      otpCode: otp,
      otpExpiry,
      otpAttempts: 0,
      otpLastSent: new Date(),
      name, // update name if they changed it
    });

    sendOTPEmail(existing, otp, 'verification').catch((err) =>
      console.error('[Auth] Failed to resend verification OTP:', err)
    );

    return res.status(200).json({
      status: 'success',
      message: 'An account with this email exists but is not verified. A new OTP has been sent.',
      data: { email, requiresOTP: true },
    });
  }

  // 2) Generate OTP
  const otp = generateOTP();
  const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

  // 3) Create user (not verified yet)
  const newUser = await User.create({
    name,
    email,
    password,
    otpCode: otp,
    otpExpiry,
    otpAttempts: 0,
    otpLastSent: new Date(),
    isEmailVerified: false,
  });

  // 4) Send OTP email (non-blocking — don't fail registration if email fails)
  sendOTPEmail(newUser, otp, 'verification').catch((err) =>
    console.error('[Auth] Failed to send verification OTP:', err)
  );

  res.status(201).json({
    status: 'success',
    message: 'Account created. Please check your email for the OTP to verify your account.',
    data: { email: newUser.email, requiresOTP: true },
  });
});

// ─── VERIFY OTP ──────────────────────────────────────────────────────────────

export const verifyOTP = catchAsync(async (req, res, next) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return next(new CustomError('Email and OTP are required.', 400));
  }

  // Fetch user with OTP fields (select: false fields need explicit selection)
  const user = await User.findOne({ email })
    .select('+otpCode +otpExpiry +otpAttempts +otpLastSent');

  if (!user) {
    return next(new CustomError('Account not found. Please register first.', 404));
  }

  if (user.isEmailVerified) {
    return next(new CustomError('Email already verified. Please log in.', 400));
  }

  // Check attempt limit
  if (user.otpAttempts >= 5) {
    return next(new CustomError('Too many incorrect OTP attempts. Please request a new OTP.', 429));
  }

  // Check expiry
  if (!user.otpExpiry || user.otpExpiry < new Date()) {
    return next(new CustomError('OTP has expired. Please request a new one.', 400));
  }

  // Check OTP match
  if (user.otpCode !== otp.toString().trim()) {
    await User.findByIdAndUpdate(user._id, { $inc: { otpAttempts: 1 } });
    const remaining = 4 - user.otpAttempts;
    return next(new CustomError(`Incorrect OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`, 400));
  }

  // ✅ OTP is valid — mark email as verified
  const verified = await User.findOneAndUpdate({
    _id: user._id, isEmailVerified: false, otpCode: user.otpCode,
    otpExpiry: { $gt: new Date() }, otpAttempts: { $lt: 5 }
  }, {
    $unset: { otpCode: 1, otpExpiry: 1, otpLastSent: 1 },
    $set: { otpAttempts: 0, isEmailVerified: true },
  });
  if (!verified) throw new CustomError('Verification code is no longer valid.', 400);
  user.isEmailVerified = true;

  await Subscription.updateOne({ userId: user._id }, {
    $setOnInsert: { userId: user._id, creditsRemaining: 5, totalCreditsEverPurchased: 0 }
  }, { upsert: true });

  // 6) Initialize Analytics
  const existingAnalytics = await Analytics.findOne({ userId: user._id });
  if (!existingAnalytics) {
    await Analytics.create({
      userId: user._id,
      weeklyProgress: [
        { day: 'Mon', score: 0 }, { day: 'Tue', score: 0 }, { day: 'Wed', score: 0 },
        { day: 'Thu', score: 0 }, { day: 'Fri', score: 0 }, { day: 'Sat', score: 0 }, { day: 'Sun', score: 0 },
      ],
      monthlyProgress: [
        { month: 'Jan', score: 0 }, { month: 'Feb', score: 0 }, { month: 'Mar', score: 0 },
        { month: 'Apr', score: 0 }, { month: 'May', score: 0 }, { month: 'Jun', score: 0 },
        { month: 'Jul', score: 0 }, { month: 'Aug', score: 0 }, { month: 'Sep', score: 0 },
        { month: 'Oct', score: 0 }, { month: 'Nov', score: 0 }, { month: 'Dec', score: 0 },
      ],
      skillsTracking: [
        { skill: 'Problem Solving', level: 20, improvement: 0, trend: [20] },
        { skill: 'Communication', level: 30, improvement: 0, trend: [30] },
        { skill: 'Technical Knowledge', level: 25, improvement: 0, trend: [25] },
      ],
    });
  }

  // 7) Initialize Profile
  const existingProfile = await Profile.findOne({ userId: user._id });
  if (!existingProfile) {
    await Profile.create({ userId: user._id });
  }

  // 8) Send welcome email (non-blocking)
  sendWelcomeEmail(user).catch((err) =>
    console.error('[Auth] Failed to send welcome email:', err)
  );

  // 9) Issue tokens and respond
  await sendTokenResponse(user, 200, res);
});

// ─── RESEND OTP ───────────────────────────────────────────────────────────────

export const resendOTP = catchAsync(async (req, res, next) => {
  const { email, type = 'verification' } = req.body;

  if (!email) {
    return next(new CustomError('Email is required.', 400));
  }

  const user = await User.findOne({ email }).select('+otpLastSent +otpCode +otpExpiry');

  if (!user) {
    return next(new CustomError('Account not found.', 404));
  }

  if (type === 'verification' && user.isEmailVerified) {
    return next(new CustomError('Email is already verified.', 400));
  }

  // Rate limit: 60 seconds cooldown between resends
  if (user.otpLastSent) {
    const secondsSinceLastSend = (Date.now() - new Date(user.otpLastSent).getTime()) / 1000;
    if (secondsSinceLastSend < 60) {
      const waitSeconds = Math.ceil(60 - secondsSinceLastSend);
      return next(new CustomError(`Please wait ${waitSeconds} seconds before requesting a new OTP.`, 429));
    }
  }

  const otp = generateOTP();
  const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

  const updateField = type === 'reset' ? 'resetPasswordOTP' : 'otpCode';
  const expiryField = type === 'reset' ? 'resetPasswordOTPExpiry' : 'otpExpiry';

  await User.findByIdAndUpdate(user._id, {
    [updateField]: otp,
    [expiryField]: otpExpiry,
    otpAttempts: 0,
    otpLastSent: new Date(),
  });

  sendOTPEmail(user, otp, type).catch((err) =>
    console.error('[Auth] Failed to resend OTP:', err)
  );

  res.status(200).json({
    status: 'success',
    message: 'OTP sent successfully. Check your email.',
    data: { email, cooldownSeconds: 60 },
  });
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────

export const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new CustomError('Please provide email and password.', 400));
  }

  // Fetch user with sensitive fields
  const user = await User.findOne({ email })
    .select('+password +loginAttempts +lockUntil +refreshToken');

  if (!user) {
    return next(new CustomError('Invalid email or password.', 401));
  }

  // Check if account is banned
  if (!user.isActive) {
    return next(new CustomError('Your account has been suspended. Please contact support.', 403));
  }

  // Check brute-force lockout
  if (user.isLocked()) {
    const waitMins = Math.ceil((user.lockUntil - Date.now()) / 60000);
    return next(new CustomError(`Account temporarily locked. Try again in ${waitMins} minute${waitMins > 1 ? 's' : ''}.`, 429));
  }

  // Verify password
  const isCorrect = await user.comparePassword(password);
  if (!isCorrect) {
    await user.incrementLoginAttempts();
    const attemptsLeft = Math.max(0, 4 - user.loginAttempts);
    return next(new CustomError(
      attemptsLeft > 0
        ? `Invalid email or password. ${attemptsLeft} attempt${attemptsLeft !== 1 ? 's' : ''} remaining before lockout.`
        : 'Invalid email or password.',
      401
    ));
  }

  // Check email verification
  if (!user.isEmailVerified) {
    // Auto-resend OTP if not verified
    const otp = generateOTP();
    await User.findByIdAndUpdate(user._id, {
      otpCode: otp,
      otpExpiry: new Date(Date.now() + 10 * 60 * 1000),
      otpAttempts: 0,
      otpLastSent: new Date(),
    });
    sendOTPEmail(user, otp, 'verification').catch(console.error);

    return next(new CustomError(
      'Email not verified. A new OTP has been sent to your email address.',
      403,
      { requiresOTP: true, email: user.email }
    ));
  }

  // Reset login attempts on success
  if (user.loginAttempts > 0) {
    await User.findByIdAndUpdate(user._id, {
      $set: { loginAttempts: 0 },
      $unset: { lockUntil: 1 },
    });
  }

  await sendTokenResponse(user, 200, res);
});

// ─── REFRESH TOKEN ────────────────────────────────────────────────────────────

export const refresh = catchAsync(async (req, res, next) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return next(new CustomError('No refresh token found. Please log in.', 401));
  }

  // Verify token
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
  } catch {
    return next(new CustomError('Invalid or expired session. Please log in again.', 401));
  }

  // Find user and validate stored token
  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user || user.refreshToken !== tokenDigest(refreshToken)) {
    return next(new CustomError('Session revoked. Please log in again.', 401));
  }

  if (!user.isActive) {
    return next(new CustomError('Account suspended.', 403));
  }

  const newAccessToken = signAccessToken(user._id);

  res.status(200).json({
    status: 'success',
    accessToken: newAccessToken,
  });
});

// ─── LOGOUT ───────────────────────────────────────────────────────────────────

export const logout = catchAsync(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (refreshToken) {
    await User.findOneAndUpdate(
      { refreshToken: tokenDigest(refreshToken) },
      { $unset: { refreshToken: 1 } }
    ).catch(() => {}); // don't fail logout even if DB update fails
  }

  const isProduction = process.env.NODE_ENV === 'production';
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/',
  });

  res.status(200).json({
    status: 'success',
    message: 'Logged out successfully.',
  });
});

// ─── FORGOT PASSWORD ──────────────────────────────────────────────────────────

export const forgotPassword = catchAsync(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new CustomError('Email is required.', 400));
  }

  const user = await User.findOne({ email }).select('+otpLastSent');

  // Always return success to prevent email enumeration
  if (!user || !user.isEmailVerified) {
    return res.status(200).json({
      status: 'success',
      message: 'If an account with that email exists, a reset OTP has been sent.',
    });
  }

  // Rate limit
  if (user.otpLastSent) {
    const secondsSinceLastSend = (Date.now() - new Date(user.otpLastSent).getTime()) / 1000;
    if (secondsSinceLastSend < 60) {
      const waitSeconds = Math.ceil(60 - secondsSinceLastSend);
      return next(new CustomError(`Please wait ${waitSeconds} seconds before requesting another reset OTP.`, 429));
    }
  }

  const otp = generateOTP();
  await User.findByIdAndUpdate(user._id, {
    resetPasswordOTP: otp,
    resetPasswordOTPExpiry: new Date(Date.now() + 10 * 60 * 1000),
    otpLastSent: new Date(),
  });

  sendOTPEmail(user, otp, 'reset').catch(console.error);

  res.status(200).json({
    status: 'success',
    message: 'If an account with that email exists, a reset OTP has been sent.',
  });
});

// ─── RESET PASSWORD ───────────────────────────────────────────────────────────

export const resetPassword = catchAsync(async (req, res, next) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return next(new CustomError('Email, OTP, and new password are required.', 400));
  }

  if (newPassword.length < 6) {
    return next(new CustomError('Password must be at least 6 characters.', 400));
  }

  const user = await User.findOne({ email })
    .select('+resetPasswordOTP +resetPasswordOTPExpiry +otpAttempts');

  if (!user) {
    return next(new CustomError('Account not found.', 404));
  }

  if (!user.resetPasswordOTP || !user.resetPasswordOTPExpiry) {
    return next(new CustomError('No password reset was requested. Please start over.', 400));
  }

  if (user.resetPasswordOTPExpiry < new Date()) {
    return next(new CustomError('Reset OTP has expired. Please request a new one.', 400));
  }

  if (user.otpAttempts >= 5) {
    return next(new CustomError('Too many incorrect attempts. Please request a new OTP.', 429));
  }

  if (user.resetPasswordOTP !== otp.toString().trim()) {
    await User.findByIdAndUpdate(user._id, { $inc: { otpAttempts: 1 } });
    return next(new CustomError('Incorrect OTP.', 400));
  }

  // Update password and invalidate all sessions
  const reset = await User.findOneAndUpdate({
    _id: user._id, resetPasswordOTP: user.resetPasswordOTP,
    resetPasswordOTPExpiry: { $gt: new Date() }, otpAttempts: { $lt: 5 }
  }, {
    password: await (async () => {
      const bcrypt = await import('bcryptjs');
      const salt = await bcrypt.default.genSalt(12);
      return bcrypt.default.hash(newPassword, salt);
    })(),
    passwordChangedAt: new Date(),
    $unset: {
      resetPasswordOTP: 1,
      resetPasswordOTPExpiry: 1,
      refreshToken: 1, // invalidate all existing sessions
    },
    $set: { otpAttempts: 0 },
  });

  if (!reset) throw new CustomError('Reset code is no longer valid.', 400);
  // Get fresh user for email
  const freshUser = await User.findById(user._id);
  sendPasswordChangedEmail(freshUser).catch(console.error);

  // Clear refresh token cookie
  const isProduction = process.env.NODE_ENV === 'production';
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/',
  });

  res.status(200).json({
    status: 'success',
    message: 'Password reset successfully. Please log in with your new password.',
  });
});

// ─── CHANGE PASSWORD (authenticated) ─────────────────────────────────────────

export const changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(new CustomError('Current password and new password are required.', 400));
  }

  if (newPassword.length < 6) {
    return next(new CustomError('New password must be at least 6 characters.', 400));
  }

  if (currentPassword === newPassword) {
    return next(new CustomError('New password must be different from the current password.', 400));
  }

  const user = await User.findById(req.user._id).select('+password');
  const isCorrect = await user.comparePassword(currentPassword);

  if (!isCorrect) {
    return next(new CustomError('Current password is incorrect.', 401));
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date();
  await user.save();

  // Invalidate all other sessions
  await User.findByIdAndUpdate(user._id, { $unset: { refreshToken: 1 } });

  sendPasswordChangedEmail(user).catch(console.error);

  res.status(200).json({
    status: 'success',
    message: 'Password changed successfully. Please log in again.',
  });
});

// ─── GET ME ────────────────────────────────────────────────────────────────────

export const getMe = catchAsync(async (req, res, next) => {
  const userId = req.user._id;

  const [user, subscription, profile, skills] = await Promise.all([
    User.findById(userId),
    Subscription.findOne({ userId }),
    Profile.findOneAndUpdate(
      { userId },
      {},
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ),
    Skill.find({ userId }),
  ]);

  if (!user) {
    return next(new CustomError('User not found.', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        onboardingCompleted: user.onboardingCompleted,
        preferredLanguage: user.preferredLanguage || 'English',
        createdAt: user.createdAt,
      },
      subscription,
      profile,
      skills,
    },
  });
});

// ─── UPDATE PROFILE ───────────────────────────────────────────────────────────

export const updateProfile = catchAsync(async (req, res, next) => {
  const {
    name, bio, github, linkedin, portfolio,
    preferredLanguage, experienceLevel, currentRole,
    education, experience, projects, skills, onboardingCompleted,
  } = req.body;

  const userId = req.user._id;

  // Update User
  const userUpdates = {};
  if (name) userUpdates.name = name;
  if (preferredLanguage) userUpdates.preferredLanguage = preferredLanguage;
  if (onboardingCompleted !== undefined) userUpdates.onboardingCompleted = onboardingCompleted;

  const user = await User.findByIdAndUpdate(userId, userUpdates, { new: true });

  // Update Profile
  const profileUpdates = {};
  if (bio !== undefined) profileUpdates.bio = bio;
  if (github !== undefined) profileUpdates.github = github;
  if (linkedin !== undefined) profileUpdates.linkedin = linkedin;
  if (portfolio !== undefined) profileUpdates.portfolio = portfolio;
  if (preferredLanguage !== undefined) profileUpdates.preferredLanguage = preferredLanguage;
  if (experienceLevel !== undefined) profileUpdates.experienceLevel = experienceLevel;
  if (currentRole !== undefined) profileUpdates.currentRole = currentRole;
  if (education !== undefined) profileUpdates.education = education;
  if (experience !== undefined) profileUpdates.experience = experience;
  if (projects !== undefined) profileUpdates.projects = projects;

  const profile = await Profile.findOneAndUpdate(
    { userId },
    { $set: profileUpdates },
    { upsert: true, new: true }
  );

  // Recalculate completion
  profile.completionPercentage = calculateCompletion(profile, user);
  await profile.save();

  // Update Skills
  if (skills !== undefined && Array.isArray(skills)) {
    await Skill.deleteMany({ userId });
    if (skills.length > 0) {
      const ops = skills.map((skillName) => ({
        updateOne: {
          filter: { userId, name: skillName },
          update: { $set: { userId, name: skillName, category: 'Technical', proficiency: 'Intermediate' } },
          upsert: true,
        },
      }));
      await Skill.bulkWrite(ops);
    }
  }

  const updatedSkills = await Skill.find({ userId });

  res.status(200).json({
    status: 'success',
    data: { user, profile, skills: updatedSkills },
  });
});
