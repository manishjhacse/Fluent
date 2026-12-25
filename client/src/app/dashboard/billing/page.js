'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.js';
import CommandRail from '../../../components/CommandRail.js';
import CreditRates from '../../../components/CreditRates.js';
import api from '../../../services/api.js';
import { scheduleLoad } from '@/services/scheduleLoad';

const money = n => '₹' + n.toLocaleString('en-IN');

export default function BillingDashboard() {
  const { user, subscription, reloadProfile, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [history, setHistory] = useState(null);
  const [demoUsed, setDemoUsed] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState(false);
  const active = useRef(false);
  const count = 5;

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/payments/history');
      setHistory(data.data.billingHistory);
      setDemoUsed(data.data.demoUsed);
    } catch { setHistory(false); }
  }, []);
  useEffect(() => {
    if (!loading && !isAuthenticated) router.replace('/login');
    if (isAuthenticated) return scheduleLoad(refresh);
  }, [loading, isAuthenticated, refresh, router]);

  function finish() {
    active.current = false;
    setBusy(false);
    void refresh();
  }

  async function confirm(orderId, response) {
    setBusy(true);
    setNotice('Verifying your test payment with Razorpay…');
    try {
      if (response) {
        await api.post('/payments/verify', {
          razorpay_order_id: orderId, razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        });
      } else {
        await api.post(`/payments/orders/${orderId}/reconcile`);
      }
      setDemoUsed(true);
      await reloadProfile();
      setNotice('Demo complete. Five credits added. No money was charged.');
    } catch {
      setNotice('Test payment pending. Select Check payment below to refresh your balance.');
    } finally { finish(); }
  }

  async function purchase(event) {
    event.preventDefault();
    if (!ready || demoUsed !== false || busy || active.current) return;
    active.current = true;
    setBusy(true);
    setNotice('');
    try {
      const { data: { data: order } } = await api.post('/payments/orders', { credits: count });
      if (!order.keyId?.startsWith('rzp_test_') || order.currency !== 'INR' || order.amount !== count * 1000 || order.credits !== count) throw new Error();
      const checkout = new window.Razorpay({
        key: order.keyId, amount: order.amount, currency: order.currency, order_id: order.orderId,
        name: 'Fluent', description: 'Demo only · 5 practice credits',
        prefill: { name: user.name, email: user.email },
        theme: { color: '#315be8' },
        handler: result => confirm(order.orderId, result),
        modal: { ondismiss: finish },
      });
      checkout.open();
    } catch (error) {
      setNotice(error.response?.data?.message || 'Checkout could not open. Please try again later.');
      finish();
    }
  }

  if (!isAuthenticated) return null;
  return <div className="workspace">
    <CommandRail/>
    <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setReady(true)}
      onError={() => setNotice('Razorpay failed to load. Refresh this page to try again.')}/>
    <main className="workspace-body reading">
      <div><h1>Credits &amp; payments</h1><p>Fluent is a personal project. Everyone gets 5 free credits on verification and one optional 5-credit demo top-up. Real purchases are unavailable.</p></div>
      <div className="grid gap-6 md:grid-cols-2">
        <form className="rounded-3xl bg-white border border-bone p-6" onSubmit={purchase}>
          <h2 className="text-xl font-semibold">{demoUsed ? 'Demo top-up used' : 'Try Razorpay checkout'}</h2>
          {demoUsed ? <p className="text-steel mt-4 leading-relaxed">
            {subscription?.creditsRemaining === 0 ? 'You’ve used all your credits.' : 'You can still use your remaining credits.'} Each account gets one demo top-up. Fluent does not sell additional credits.
          </p> : <>
            <p className="text-steel mt-3 leading-relaxed">The ₹50 payment is simulated. You won’t be charged. Never enter real banking details.</p>
            <div className="my-4 rounded-2xl bg-linen p-4 text-sm leading-relaxed">
              <h3 className="font-semibold text-navy">How to complete the demo</h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-steel marker:font-semibold marker:text-cobalt">
                <li>Click <strong>Try test payment</strong> below.</li>
                <li>Select <strong>Netbanking</strong> (Internet Banking) and choose any listed bank.</li>
                <li>Continue to the mock bank page and click <strong>Success</strong>.</li>
              </ol>
              <p className="mt-3 text-steel">Fluent adds 5 credits after verification.</p>
            </div>
            <button type="submit" disabled={busy || !ready || demoUsed !== false} className="flex gap-2 items-center justify-center w-full bg-cobalt text-white font-semibold rounded-xl p-4 disabled:opacity-50">
              {busy ? 'Processing…' : 'Try test payment · Get 5 credits'} <ArrowRight size={18}/>
            </button>
            <p className="mt-3 text-sm text-steel">If you prefer UPI, use the test ID <strong>success@razorpay</strong> when available.</p>
            <p className="text-xs mt-4 text-steel leading-relaxed"><ShieldCheck className="inline mr-1" size={16}/>Test mode only · <Link href="/terms" className="underline">Terms</Link> · <Link href="/refund" className="underline">Demo policy</Link></p>
          </>}
        </form>
        <section className="rounded-3xl bg-white border border-bone p-6">
          <h2 className="font-semibold">Available balance</h2>
          <p className="text-3xl font-semibold my-2 text-cobalt">{subscription?.creditsRemaining ?? 0} credits</p>
          <CreditRates/>
        </section>
      </div>
      <p role="status" className="text-cobalt font-semibold my-5">{notice}</p>
      <section className="rounded-3xl bg-white border border-bone p-6">
        <h2 className="text-xl font-semibold mb-4">Recent orders</h2>
        {history === null ? 'Loading…' : history === false ? <button onClick={refresh}>Retry loading orders</button> :
          !history.length ? 'No orders yet.' : history.map(p => <div key={p._id} className="flex flex-wrap justify-between items-center gap-3 py-4 border-t border-bone text-sm">
            <div><strong>{p.planType === 'demo' && 'Test · '}{p.credits ? p.credits + ' credits' : 'Past purchase'} · {money(p.amount)}</strong>
              <p className="text-xs text-steel mt-1">{new Date(p.createdAt).toLocaleDateString('en-IN')} · {p.razorpayPaymentId || p.razorpayOrderId}</p>
            </div>
            <span className="capitalize">{p.status === 'success' ? 'Completed' : p.status}</span>
            {p.status === 'pending' && p.planType === 'demo' && <button disabled={busy} className="text-cobalt underline" onClick={() => confirm(p.razorpayOrderId)}>Check payment</button>}
          </div>)}
      </section>
      <p className="text-sm text-steel mt-6">For help, email <a className="underline" href="mailto:jhamanish.cse25@gmail.com">jhamanish.cse25@gmail.com</a> with your order or payment ID.</p>
    </main>
  </div>;
}
