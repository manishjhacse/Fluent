import dotenv from 'dotenv';
import dns from 'dns';

dotenv.config();

console.log('╔══════════════════════════════════════════════════════════╗');
console.log('║        AI Interview Platform - Production Checks         ║');
console.log('╚══════════════════════════════════════════════════════════╝\n');

let hasErrors = false;
let hasWarnings = false;

function reportError(msg) {
  console.error(` ❌ [ERROR] ${msg}`);
  hasErrors = true;
}

function reportWarning(msg) {
  console.warn(` ⚠️ [WARNING] ${msg}`);
  hasWarnings = true;
}

function reportSuccess(msg) {
  console.log(`  [OK] ${msg}`);
}

// 1. Check Required Variables
const MONGODB_URI = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;

if (!MONGODB_URI) {
  reportError('MONGODB_URI is not defined.');
} else if (!MONGODB_URI.startsWith('mongodb://') && !MONGODB_URI.startsWith('mongodb+srv://')) {
  reportError('MONGODB_URI must start with "mongodb://" or "mongodb+srv://".');
} else {
  reportSuccess('MONGODB_URI schema is valid.');
}

if (!JWT_SECRET) {
  reportError('JWT_SECRET is not defined.');
} else if (JWT_SECRET.length < 32) {
  reportWarning('JWT_SECRET should be at least 32 characters long for production security.');
} else {
  reportSuccess('JWT_SECRET meets minimum security length.');
}

if (!JWT_REFRESH_SECRET) {
  reportError('JWT_REFRESH_SECRET is not defined.');
} else if (JWT_REFRESH_SECRET.length < 32) {
  reportWarning('JWT_REFRESH_SECRET should be at least 32 characters long.');
} else {
  reportSuccess('JWT_REFRESH_SECRET meets minimum length.');
}

// 2. Check Resend config
const RESEND_API_KEY = process.env.RESEND_API_KEY;
if (!RESEND_API_KEY) {
  reportWarning('RESEND_API_KEY is not defined. Email verification is unavailable.');
} else if (!RESEND_API_KEY.startsWith('re_')) {
  reportError('RESEND_API_KEY does not start with "re_". Please check your Resend dashboard.');
} else {
  reportSuccess('RESEND_API_KEY format is correct.');
}

// 3. Check ImageKit config
const IMAGEKIT_PRIVATE_KEY = process.env.IMAGEKIT_PRIVATE_KEY;
const IMAGEKIT_PUBLIC_KEY = process.env.IMAGEKIT_PUBLIC_KEY;
const IMAGEKIT_URL_ENDPOINT = process.env.IMAGEKIT_URL_ENDPOINT;

if (!IMAGEKIT_PRIVATE_KEY || !IMAGEKIT_PUBLIC_KEY || !IMAGEKIT_URL_ENDPOINT) {
  reportError('ImageKit credentials are required for resume uploads. Set IMAGEKIT_PRIVATE_KEY, IMAGEKIT_PUBLIC_KEY, and IMAGEKIT_URL_ENDPOINT.');
} else {
  reportSuccess('ImageKit credentials are set.');
}

// 4. Check DeepSeek configuration
if (!process.env.DEEPSEEK_API_KEY?.trim()) {
  reportError('Set DEEPSEEK_API_KEY for AI features.');
} else {
  reportSuccess('DeepSeek API key configured.');
}

// 5. Check Razorpay
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

if (!process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET === RAZORPAY_KEY_SECRET) reportWarning('Configure a separate Razorpay webhook secret for payment recovery.');
if (process.env.NODE_ENV === 'production' && !RAZORPAY_KEY_ID?.startsWith('rzp_live_')) reportError('Production checkout needs live Razorpay credentials.');
if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
  reportWarning('Razorpay keys are unset. Credit checkout is disabled.');
} else {
  reportSuccess('Razorpay key pair present.');
}

console.log('\n------------------------------------------------------------');
if (hasErrors) {
  console.log(' SYSTEM STATUS:  FAILED PRODUCTION VERIFICATION.');
  console.log('Please resolve the critical [ERROR] items before launching.\n');
  process.exit(1);
} else if (hasWarnings) {
  console.log(' SYSTEM STATUS:  PASSED WITH WARNINGS.');
  console.log('Verify warnings above to ensure optimal production readiness.\n');
} else {
  console.log(' SYSTEM STATUS:  SUCCESS - ALL CONTROLS PASS!');
  console.log('Your production environment is perfectly secure & ready.\n');
}
