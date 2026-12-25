import { expireSessions } from './services/interviewSession.js';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import connectDB from './config/db.js';
import errorHandler from './middleware/errorHandler.js';

// ─── Env Validation ───────────────────────────────────────────────────────────

const REQUIRED_VARS = ['MONGODB_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];
const OPTIONAL_VARS = ['DEEPSEEK_API_KEY', 'RESEND_API_KEY', 'IMAGEKIT_PRIVATE_KEY', 'RAZORPAY_KEY_ID'];

const missing = REQUIRED_VARS.filter(v => !process.env[v]);
if (missing.length > 0) {
  console.error(`[STARTUP] FATAL: Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

OPTIONAL_VARS.forEach(v => {
  if (!process.env[v]) console.warn(`[STARTUP] Warning: Optional env var ${v} is not set.`);
});

// ─── DB ───────────────────────────────────────────────────────────────────────

connectDB();

// ─── App ──────────────────────────────────────────────────────────────────────

const app = express();

// Trust only the proxy hops configured for this deployment.
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS || 0));

// ─── Security ─────────────────────────────────────────────────────────────────

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false, // handled by Next.js on frontend
}));

const allowedOrigins = [
  process.env.FRONTEND_URL,
  ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:3000', 'http://127.0.0.1:3000']),
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`CORS: Origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ─── Rate Limiting ────────────────────────────────────────────────────────────

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { status: 'fail', message: 'Too many requests. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { status: 'fail', message: 'AI rate limit reached. Please wait before making more interview requests.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  validate: { keyGeneratorIpFallback: false },
});

app.use('/api', globalLimiter);

// ─── Parsers ──────────────────────────────────────────────────────────────────

app.use((req, res, next) => {
  // Skip express.json() for Razorpay webhook route (needs raw body)
  if (req.path === '/api/payments/webhook') return next();
  express.json({ limit: req.path.startsWith('/api/payments/') ? '8kb' : '1mb' })(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// NoSQL injection sanitization
app.use(mongoSanitize());

// ─── Compression ──────────────────────────────────────────────────────────────

app.use(compression());

// ─── Static Files ─────────────────────────────────────────────────────────────



// ─── Health Check ─────────────────────────────────────────────────────────────

app.get('/api/health', async (req, res) => {
  const mongoose = await import('mongoose');
  const dbState = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.status(200).json({
    status: 'success',
    message: 'Fluent API is running',
    environment: process.env.NODE_ENV || 'development',
    database: dbState[mongoose.default.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    memoryMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    ai: {
      deepseekConfigured: Boolean(process.env.DEEPSEEK_API_KEY?.trim()),
    },
  });
});

// ─── Routes ───────────────────────────────────────────────────────────────────

import authRouter from './routes/authRoutes.js';
import resumeRouter from './routes/resumeRoutes.js';
import interviewRouter from './routes/interviewRoutes.js';
import paymentRouter from './routes/paymentRoutes.js';
import analyticsRouter from './routes/analyticsRoutes.js';
import adminRouter from './routes/adminRoutes.js';

app.use('/api/auth', authRouter);
app.use('/api/resumes', resumeRouter);
app.use('/api/interviews', aiLimiter, interviewRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/admin', adminRouter);

// ─── 404 ─────────────────────────────────────────────────────────────────────

app.all('*', (req, res) => {
  res.status(404).json({ status: 'fail', message: `Route ${req.method} ${req.originalUrl} not found.` });
});

// ─── Global Error Handler ──────────────────────────────────────────────────────

app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  const sweep = () => expireSessions().catch(err => console.error('Interview expiry failed', err.message));
  sweep();
  setInterval(sweep, 30000).unref();
  console.log(`[SERVER] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  console.log(`[SERVER] Health check: http://localhost:${PORT}/api/health`);
});

export default app;
