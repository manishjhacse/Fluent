import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false, // never returned in queries
  },
  role: {
    type: String,
    enum: ['student', 'admin'],
    default: 'student',
  },
  avatar: {
    type: String,
    default: '',
  },

  // ---- Email Verification (OTP-based) ----
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  otpCode: {
    type: String,
    select: false,
  },
  otpExpiry: {
    type: Date,
    select: false,
  },
  otpAttempts: {
    type: Number,
    default: 0,
    select: false,
  },
  otpLastSent: {
    type: Date,
    select: false,
  },

  // ---- Password Reset ----
  resetPasswordOTP: {
    type: String,
    select: false,
  },
  resetPasswordOTPExpiry: {
    type: Date,
    select: false,
  },
  passwordChangedAt: {
    type: Date,
  },

  // ---- Security ----
  refreshToken: {
    type: String,
    select: false,
  },
  loginAttempts: {
    type: Number,
    default: 0,
    select: false,
  },
  lockUntil: {
    type: Date,
    select: false,
  },
  isActive: {
    type: Boolean,
    default: true, // admin can ban/unban
  },

  // ---- Profile Basics ----
  skills: [String],
  experience: {
    type: String,
    default: '',
  },
  education: {
    type: String,
    default: '',
  },
  github: String,
  linkedin: String,
  portfolio: String,
  preferredLanguage: {
    type: String,
    default: 'English',
  },

  // ---- Onboarding ----
  onboardingCompleted: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

// ---- Indexes ----
userSchema.index({ isActive: 1 });

// ---- Hash password before saving ----
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    if (this.isModified('password') && !this.isNew) {
      this.passwordChangedAt = new Date(Date.now() - 1000); // 1s in past so new token is valid
    }
    next();
  } catch (error) {
    next(error);
  }
});

// ---- Compare password ----
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ---- Check if password changed after JWT was issued ----
userSchema.methods.changedPasswordAfter = function (jwtTimestamp) {
  if (this.passwordChangedAt) {
    const changedTs = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return jwtTimestamp < changedTs;
  }
  return false;
};

// ---- Brute-force lockout helpers ----
userSchema.methods.isLocked = function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

userSchema.methods.incrementLoginAttempts = async function () {
  // If lock has expired, reset and start fresh
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $set: { loginAttempts: 1 },
      $unset: { lockUntil: 1 },
    });
  }
  const updates = { $inc: { loginAttempts: 1 } };
  // Lock after 5 attempts for 15 minutes
  if (this.loginAttempts + 1 >= 5 && !this.isLocked()) {
    updates.$set = { lockUntil: new Date(Date.now() + 15 * 60 * 1000) };
  }
  return this.updateOne(updates);
};

const User = mongoose.model('User', userSchema);
export default User;
