import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { debit, restore, validQuantity, interviewPrice, UNIT_PAISE } from '../src/services/credits.js';
import Subscription from '../src/models/Subscription.js';
import Payment from '../src/models/Payment.js';
import Invoice from '../src/models/Invoice.js';
import User from '../src/models/User.js';
import { settle, matchesCapture, signed, createOrder, verifyPaymentSignature, handleWebhook } from '../src/controllers/paymentController.js';
import paymentRoutes from '../src/routes/paymentRoutes.js';
import { protect } from '../src/middleware/authMiddleware.js';

const order = { _id: 'orderRecord', userId: 'owner', credits: 7, amount: 70,
  currency: 'INR', status: 'pending', razorpayOrderId: 'order_abcdefgh' };
const capture = { id: 'pay_abcdefghi', order_id: order.razorpayOrderId, amount: 7000,
  currency: 'INR', status: 'captured', captured: true, amount_refunded: 0 };
const invoke = (handler, body, headers = {}) => new Promise((resolve, reject) =>
  handler({ user: { _id: 'owner' }, body, headers }, { json: resolve, sendStatus: resolve }, reject));
process.env.NODE_ENV = 'test';
process.env.RAZORPAY_KEY_ID = 'rzp_test_offline';
process.env.RAZORPAY_KEY_SECRET = 'offline-only';
process.env.RAZORPAY_WEBHOOK_SECRET = 'offline-webhook';

test('signup balance, purchases and interview boundaries', () => {
  const sub = new Subscription();
  assert.equal(sub.creditsRemaining, 5);
  assert.equal(sub.totalCreditsEverPurchased, 0);
  for (const [difficulty, duration, cost] of [['easy',15,2],['medium',20,2],['hard',15,3],['medium',21,3],['hard',30,3]]) {
    assert.equal(interviewPrice(difficulty, duration), cost);
  }
  assert.throws(() => interviewPrice('other', 10));
  assert.throws(() => interviewPrice('easy', '20'));
  assert.equal(UNIT_PAISE * order.credits, capture.amount);
  for (const n of [0,-1,0.5,'5',null,10001,NaN,Infinity]) assert.equal(validQuantity(n), false);
});

test('all payment endpoints except signed webhook require authentication', async () => {
  const guard = paymentRoutes.stack.findIndex(layer => layer.handle === protect);
  assert.ok(guard > 0);
  assert.deepEqual(paymentRoutes.stack.slice(0,guard).map(layer => layer.route?.path), ['/webhook']);
  await assert.rejects(invoke(protect, {}), { statusCode: 401 });
  await assert.rejects(invoke(handleWebhook, Buffer.from('{}')), { statusCode: 400 });
});

test('order request rejects extra pricing fields and production refuses test credentials', async () => {
  await assert.rejects(invoke(createOrder, { credits: 5, amount: 1 }), { statusCode: 400 });
  process.env.NODE_ENV = 'production';
  try { await assert.rejects(invoke(createOrder, { credits: 5 }), { statusCode: 503 }); }
  finally { process.env.NODE_ENV = 'test'; }
});

test('verification looks up the authenticated owner, rejects unknown orders and invalid signatures', async t => {
  const body = { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: capture.id };
  const finder = t.mock.method(Payment, 'findOne', async query => {
    assert.equal(query.userId, 'owner');
    assert.equal(query.razorpayOrderId, order.razorpayOrderId);
    return null;
  });
  await assert.rejects(invoke(verifyPaymentSignature, body), { statusCode: 404 });
  finder.mock.mockImplementation(async () => order);
  await assert.rejects(invoke(verifyPaymentSignature, body), { statusCode: 400 });
});

test('webhook signatures cover the exact raw bytes and require a secret', () => {
  const raw = Buffer.from('{ "event": "payment.captured" }');
  const signature = crypto.createHmac('sha256', 'offline-webhook').update(raw).digest('hex');
  assert.ok(signed(raw, signature, 'offline-webhook'));
  assert.ok(!signed(raw, signature, ''));
  assert.ok(!signed(Buffer.from(JSON.stringify(JSON.parse(raw))), signature, 'offline-webhook'));
});

test('only exact, unrefunded INR captures qualify', () => {
  assert.ok(matchesCapture(order, capture, capture.id));
  for (const change of [{ amount: 6999 }, { currency: 'USD' }, { status: 'authorized' }, { captured: false },
    { amount_refunded: 1 }, { order_id: 'order_different' }, { id: 'pay_different' }]) {
    assert.equal(matchesCapture(order, { ...capture, ...change }, capture.id), false);
  }
  assert.equal(matchesCapture({ ...order, credits: 8 }, capture, capture.id), false);
});

test('concurrent settlement and retry after invoice failure apply a purchase only once', async t => {
  let balance = 0, billed = false, attempts = 0, applied = false;
  const api = { payments: { fetch: async () => capture } };
  t.mock.method(Payment, 'findOneAndUpdate', async () => order);
  t.mock.method(Subscription, 'updateOne', async (query, update) => {
    assert.equal(query.userId, order.userId);
    assert.equal(query.appliedOrders.$ne, order.razorpayOrderId);
    assert.equal(update.$addToSet.appliedOrders, order.razorpayOrderId);
    if (applied) return { modifiedCount: 0 };
    applied = true;
    balance += update.$inc.creditsRemaining;
    return { modifiedCount: 1 };
  });
  t.mock.method(Subscription, 'exists', async () => applied);
  t.mock.method(Invoice, 'updateOne', async filter => {
    assert.equal(filter._id, order._id);
    if (!attempts++) throw Error('invoice temporarily unavailable');
  });
  t.mock.method(Payment, 'updateOne', async () => {
    const modifiedCount = billed ? 0 : 1;
    billed = true;
    return { modifiedCount };
  });
  t.mock.method(User, 'findById', async () => null);
  const pay = () => settle(order, capture.id, api);
  await assert.rejects(pay(), /invoice/);
  await Promise.all([pay(),pay()]);
  assert.equal(balance, 7);
  assert.equal(billed, true);
});

test('concurrent reservations cannot overdraw and failed work can be credited back', async t => {
  let balance = 5;
  t.mock.method(Subscription, 'findOneAndUpdate', async (query, update) => {
    assert.equal(query.userId, order.userId);
    if (balance < query.creditsRemaining.$gte) return null;
    balance += update.$inc.creditsRemaining;
    return { creditsRemaining: balance };
  });
  t.mock.method(Subscription, 'updateOne', async (query, update) => { balance += update.$inc.creditsRemaining; });
  const results = await Promise.allSettled([debit('owner',3),debit('owner',3)]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  await debit('owner',1);
  assert.equal(balance, 1);
  await restore('owner',1);
  assert.equal(balance, 2);
});
