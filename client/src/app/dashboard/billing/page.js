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
  const [quantity, setQuantity] = useState('5');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState(false);
  const active = useRef(false);
  const count = Number(quantity);
  const valid = /^[1-9][0-9]*$/.test(quantity) && count <= 10000;

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/payments/history');
      setHistory(data.data.billingHistory);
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
    setNotice('Checking payment with Razorpay…');
    try {
      if (response) {
        await api.post('/payments/verify', {
          razorpay_order_id: orderId, razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        });
      } else {
        await api.post(`/payments/orders/${orderId}/reconcile`);
      }
      await reloadProfile();
      setNotice('Payment verified. Your credit balance is up to date.');
    } catch {
      setNotice('Payment not confirmed yet. If you were charged, use Check payment below before paying again.');
    } finally { finish(); }
  }

  async function purchase(event) {
    event.preventDefault();
    if (!ready || !valid || busy || active.current) return;
    active.current = true;
    setBusy(true);
    setNotice('');
    try {
      const { data: { data: order } } = await api.post('/payments/orders', { credits: count });
      if (order.currency !== 'INR' || order.amount !== count * 1000 || order.credits !== count) throw new Error();
      const checkout = new window.Razorpay({
        key: order.keyId, amount: order.amount, currency: order.currency, order_id: order.orderId,
        name: 'Fluent', description: count + ' practice credits',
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
      <div><h1>Credits &amp; payments</h1><p>Buy only what you need. Credits never expire and there are no recurring charges.</p></div>
      <div className="grid gap-6 md:grid-cols-2">
        <form className="rounded-3xl bg-white border border-bone p-6" onSubmit={purchase}>
          <label htmlFor="quantity" className="font-semibold">How many credits?</label>
          <div className="flex gap-4 items-center mt-4">
            <input id="quantity" className="border border-bone rounded-xl p-3 w-28" inputMode="numeric" required
              value={quantity} onChange={e => setQuantity(e.target.value)} disabled={busy} aria-invalid={!valid}/>
            <span className="text-steel">× ₹10 each</span>
          </div>
          <p className="text-sm text-steel my-4">Enter a whole number from 1 to 10,000.</p>
          <button type="submit" disabled={busy || !valid || !ready} className="flex gap-2 items-center justify-center w-full bg-cobalt text-white font-semibold rounded-xl p-4 disabled:opacity-50">
            {busy ? 'Processing…' : valid ? 'Pay ' + money(count * 10) : 'Enter credits'} <ArrowRight size={18}/>
          </button>
          <p className="text-xs mt-4 text-steel leading-relaxed"><ShieldCheck className="inline mr-1" size={16}/>One-time payment via Razorpay. Review the <Link href="/terms" className="underline">terms</Link> and <Link href="/refund" className="underline">refund policy</Link> before paying.</p>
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
            <div><strong>{p.credits ? p.credits + ' credits' : 'Past purchase'} · {money(p.amount)}</strong>
              <p className="text-xs text-steel mt-1">{new Date(p.createdAt).toLocaleDateString('en-IN')} · {p.razorpayPaymentId || p.razorpayOrderId}</p>
            </div>
            <span className="capitalize">{p.status === 'success' ? 'Paid' : p.status}</span>
            {p.status === 'pending' && p.credits && <button disabled={busy} className="text-cobalt underline" onClick={() => confirm(p.razorpayOrderId)}>Check payment</button>}
          </div>)}
      </section>
      <p className="text-sm text-steel mt-6">For help, email <a className="underline" href="mailto:jhamanish.cse25@gmail.com">jhamanish.cse25@gmail.com</a> with your order or payment ID.</p>
    </main>
  </div>;
}
