import express from 'express';
import rateLimit from 'express-rate-limit';
import { createOrder, verifyPaymentSignature, getBillingHistory, getInvoices, handleWebhook, reconcile } from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();
const limit = rateLimit({ windowMs: 60000, max: 15, keyGenerator: req => String(req.user._id) });
router.post('/webhook', express.raw({ type: 'application/json', limit: '256kb', inflate: false }), handleWebhook);
router.use(protect);
router.post('/orders', limit, createOrder);
router.post('/verify', limit, verifyPaymentSignature);
router.post('/orders/:id/reconcile', limit, reconcile);
router.get('/history', getBillingHistory);
router.get('/invoices', getInvoices);
export default router;
