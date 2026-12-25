import test from 'node:test';
import assert from 'node:assert/strict';
import { protect } from '../src/middleware/authMiddleware.js';
import auth from '../src/routes/authRoutes.js';
import admin from '../src/routes/adminRoutes.js';
import analytics from '../src/routes/analyticsRoutes.js';
import interviews from '../src/routes/interviewRoutes.js';
import resumes from '../src/routes/resumeRoutes.js';
import payments from '../src/routes/paymentRoutes.js';

test('only the account entry routes, shared report and signed webhook precede authentication', t => {
  let protectedCount = 0;
  for (const [router, publicPaths] of [
    [auth, ['/register','/verify-otp','/resend-otp','/login','/refresh','/logout','/forgot-password','/reset-password']],
    [admin, []], [analytics, []], [interviews, ['/share/:token']], [resumes, []], [payments, ['/webhook']],
  ]) {
    const authIndex = router.stack.findIndex(layer => layer.handle === protect);
    assert.ok(authIndex >= 0);
    const publicRoutes = router.stack.slice(0, authIndex).filter(layer => layer.route);
    assert.deepEqual(publicRoutes.map(layer => layer.route.path), publicPaths);
    protectedCount += router.stack.slice(authIndex).filter(layer => layer.route).length;
  }
  t.diagnostic(protectedCount + ' authenticated routes checked');
});

test('admin role guard rejects a verified student before every admin route', () => {
  const guard = admin.stack[1];
  assert.equal(admin.stack[0].handle, protect);
  assert.equal(guard.route, undefined);
  let result;
  guard.handle({ user: { role: 'student' } }, {}, error => { result = error; });
  assert.equal(result.statusCode, 403);
  guard.handle({ user: { role: 'admin' } }, {}, error => { result = error; });
  assert.equal(result, undefined);
});
