import Razorpay from 'razorpay';
import crypto from 'node:crypto';
import Payment from '../models/Payment.js';
import Subscription from '../models/Subscription.js';
import Invoice from '../models/Invoice.js';
import User from '../models/User.js';
import AdminSettings from '../models/AdminSettings.js';
import CustomError from '../utils/CustomError.js';
import { catchAsync } from '../middleware/errorHandler.js';
import { sendPaymentConfirmationEmail } from '../utils/emailService.js';
import { UNIT_PAISE, validQuantity } from '../services/credits.js';

const orderId = /^order_[a-zA-Z0-9]{5,64}$/;
const paymentId = /^pay_[a-zA-Z0-9]{5,64}$/;
const validId = (value, pattern) => typeof value === 'string' && pattern.test(value);

function credentials() {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret, RAZORPAY_WEBHOOK_SECRET: webhook } = process.env;
  const production = process.env.NODE_ENV === 'production';
  if (!/^rzp_(live|test)_[A-Za-z0-9]+$/.test(id) || !secret?.trim() ||
      (production && (!id.startsWith('rzp_live_') || !webhook?.trim() || webhook === secret))) {
    throw new CustomError('Payment verification is not configured.', 503);
  }
  return { id, secret, webhook, api: new Razorpay({ key_id: id, key_secret: secret }) };
}

export function signed(data, signature, secret) {
  if (!secret?.trim() || !validId(signature, /^[a-f0-9]{64}$/i)) return false;
  const expected = crypto.createHmac('sha256', secret).update(data).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

async function gateway(request) {
  try { return await request(); }
  catch { throw new CustomError('Razorpay is unavailable. Check payment history before retrying.', 502); }
}

export const createOrder = catchAsync(async (req, res) => {
  const credits = req.body?.credits;
  if (!validQuantity(credits) || Object.keys(req.body).length !== 1) {
    throw new CustomError('Enter a whole number of credits from 1 to 10,000.', 400);
  }
  const { api, id } = credentials();
  const settings = await AdminSettings.findOne({ key: 'system_config' });
  if (settings?.featureFlags?.enablePremiumPlans === false || settings?.featureFlags?.enableMaintenanceMode) {
    throw new CustomError('Purchases are temporarily paused.', 503);
  }
  const userId = req.user._id;
  if (!await Subscription.exists({ userId })) throw new CustomError('Credit account unavailable.', 409);
  const amount = credits * UNIT_PAISE;
  const order = await gateway(() => api.orders.create({
    amount, currency: 'INR', receipt: crypto.randomUUID(), partial_payment: false,
    notes: { userId: String(userId), credits: String(credits) },
  }));
  if (!validId(order.id, orderId) || Number(order.amount) !== amount || order.currency !== 'INR') {
    throw new CustomError('Order details could not be verified.', 502);
  }
  await Payment.create({
    userId, credits, amount: amount / 100, planType: 'credits', gatewayKeyId: id,
    razorpayOrderId: order.id, currency: 'INR', status: 'pending',
  });
  res.status(201).json({ status: 'success', data: { orderId: order.id, keyId: id, amount, credits, currency: 'INR' } });
});

export function matchesCapture(order, capture, id) {
  return validQuantity(order.credits) && order.amount * 100 === order.credits * UNIT_PAISE &&
    order.currency === 'INR' && capture?.currency === order.currency &&
    capture.amount === order.amount * 100 && capture.order_id === order.razorpayOrderId &&
    capture.id === id && capture.status === 'captured' && capture.captured === true &&
    capture.amount_refunded === 0;
}

// The wallet records the order and increments the balance in a single write.
// Retries can repair an interrupted invoice or status update without paying twice.
export async function settle(order, id, api) {
  if (order.status === 'success' && order.razorpayPaymentId === id) return;
  if (order.status !== 'pending') throw new CustomError('Order is closed.', 409);
  const capture = await gateway(() => api.payments.fetch(id));
  if (!matchesCapture(order, capture, id)) throw new CustomError('Payment capture is not confirmed.', 409);
  const { _id, userId, credits, amount, razorpayOrderId } = order;
  const claimed = await Payment.findOneAndUpdate({
    _id, status: 'pending', razorpayPaymentId: { $in: ['', id] },
  }, { $set: { razorpayPaymentId: id } });
  if (!claimed) {
    if (await Payment.exists({ _id, status: 'success', razorpayPaymentId: id })) return;
    throw new CustomError('Payment reference conflict.', 409);
  }
  const result = await Subscription.updateOne({ userId, appliedOrders: { $ne: razorpayOrderId } }, {
    $addToSet: { appliedOrders: razorpayOrderId },
    $inc: { creditsRemaining: credits, totalCreditsEverPurchased: credits },
  });
  if (!result.modifiedCount && !await Subscription.exists({ userId, appliedOrders: razorpayOrderId })) {
    throw new CustomError('Credit account unavailable.', 503);
  }
  await Invoice.updateOne({ _id }, { $setOnInsert: {
    userId, paymentId: _id, amount, planType: 'credits', invoiceNumber: 'VC-' + _id, status: 'paid',
  } }, { upsert: true });
  const completed = await Payment.updateOne({ _id, status: 'pending', razorpayPaymentId: id }, { status: 'success' });
  if (completed.modifiedCount) {
    User.findById(userId).then(user => user && sendPaymentConfirmationEmail(user, credits, amount, id))
      .catch(() => console.warn('Payment receipt email unavailable.'));
  }
}

async function ownedOrder(req, id, key) {
  if (!validId(id, orderId)) throw new CustomError('Invalid order reference.', 400);
  const order = await Payment.findOne({ userId: req.user._id, razorpayOrderId: id, gatewayKeyId: key, planType: 'credits' });
  if (!order) throw new CustomError('Order not found.', 404);
  return order;
}

export const verifyPaymentSignature = catchAsync(async (req, res) => {
  const { id, api, secret } = credentials();
  const { razorpay_order_id, razorpay_payment_id: pid, razorpay_signature } = req.body;
  const order = await ownedOrder(req, razorpay_order_id, id);
  if (!validId(pid, paymentId) || !signed(order.razorpayOrderId + '|' + pid, razorpay_signature, secret)) {
    throw new CustomError('Payment signature could not be verified.', 400);
  }
  await settle(order, pid, api);
  res.json({ status: 'success' });
});

// Recover a lost checkout callback using only provider-side payment details.
export const reconcile = catchAsync(async (req, res) => {
  const { id, api } = credentials();
  const order = await ownedOrder(req, req.params.id, id);
  if (order.status !== 'success') {
    const payments = await gateway(() => api.orders.fetchPayments(order.razorpayOrderId));
    const capture = payments.items?.find(item => item.status === 'captured');
    if (!validId(capture?.id, paymentId)) throw new CustomError('No captured payment yet. Check again later.', 409);
    await settle(order, capture.id, api);
  }
  res.json({ status: 'success' });
});

export const handleWebhook = catchAsync(async (req, res) => {
  const { id, api, webhook, secret } = credentials();
  if (webhook === secret || !Buffer.isBuffer(req.body) || !signed(req.body, req.headers['x-razorpay-signature'], webhook)) {
    throw new CustomError('Invalid webhook signature.', 400);
  }
  let event;
  try { event = JSON.parse(req.body.toString('utf8')); }
  catch { throw new CustomError('Invalid webhook payload.', 400); }
  if (['payment.captured', 'order.paid'].includes(event?.event)) {
    const payment = event.payload?.payment?.entity;
    if (!validId(payment?.order_id, orderId) || !validId(payment.id, paymentId)) throw new CustomError('Invalid payment.', 400);
    const order = await Payment.findOne({ razorpayOrderId: payment.order_id, gatewayKeyId: id, planType: 'credits' });
    if (order) await settle(order, payment.id, api);
  }
  res.sendStatus(200);
});

export const getBillingHistory = catchAsync(async (req, res) => {
  const billingHistory = await Payment.find({ userId: req.user._id })
    .select('amount currency status credits createdAt razorpayOrderId razorpayPaymentId').sort({ createdAt: -1 }).limit(100);
  res.json({ status: 'success', data: { billingHistory } });
});

export const getInvoices = catchAsync(async (req, res) => {
  const invoices = await Invoice.find({ userId: req.user._id }).select('-planType').sort({ issuedAt: -1 });
  res.json({ status: 'success', data: { invoices } });
});
