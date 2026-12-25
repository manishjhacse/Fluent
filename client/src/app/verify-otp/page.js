'use client';

import AccountLayout from '../../components/AccountLayout';
import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext.js';
import toast from '../../components/Toaster.js';

function OtpInput({ otp, setOtp, otpRefs }) {
  const handleChange = (index, val) => {
    const digits = val.replace(/\D/g, '');
    if (!digits && val) return;
    const newOtp = [...otp];
    if (digits.length > 1) {
      const pasted = digits.slice(0, 6);
      const updated = [...otp];
      for (let i = 0; i < pasted.length && index + i < 6; i++) updated[index + i] = pasted[i];
      setOtp(updated);
      otpRefs.current[Math.min(index + pasted.length, 5)]?.focus();
      return;
    }
    newOtp[index] = digits.slice(-1);
    setOtp(newOtp);
    if (digits && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        const n = [...otp]; n[index - 1] = ''; setOtp(n);
        otpRefs.current[index - 1]?.focus();
      } else { const n = [...otp]; n[index] = ''; setOtp(n); }
    }
    if (e.key === 'ArrowLeft' && index > 0) otpRefs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < 5) otpRefs.current[index + 1]?.focus();
  };

  return (
    <div className="flex gap-2 justify-center">
      {otp.map((digit, i) => (
        <input
          key={i}
          ref={(el) => (otpRefs.current[i] = el)}
          type="text"
          inputMode="numeric"
          maxLength={6}
          aria-label={`Digit ${i + 1} of 6`}
          value={digit}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          className={`w-12 h-14 text-center font-mono text-2xl font-bold rounded-2xl border-2 outline-none transition-all duration-150 caret-cobalt focus:border-cobalt focus:ring-4 focus:ring-cobalt/15 ${
            digit
              ? 'border-cobalt bg-cobalt-light text-navy'
              : 'border-bone-dark bg-white text-navy'
          }`}
          placeholder="·"
          autoFocus={i === 0}
          id={`otp-verify-${i}`}
        />
      ))}
    </div>
  );
}

function VerifyOTPContent() {
  const { verifyOTP, resendOTP } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get('email') || '';

  const [email, setEmail] = useState(emailParam);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [type] = useState('verification');
  const otpRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) return toast.error('Incomplete code', 'Please enter all 6 digits.');
    setSubmitting(true);
    const res = await verifyOTP(email, code);
    setSubmitting(false);
    if (res.success) {
      toast.success('Account verified!', 'Setting up your profile...');
      router.push('/onboarding');
    } else {
      toast.error('Invalid code', res.message || 'Please check the code and try again.');
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    const res = await resendOTP(email, type);
    if (res.success) {
      setCooldown(60);
      toast.success('New code sent', 'Check your inbox.');
    } else {
      toast.error('Resend failed', res.message || 'Could not resend code.');
    }
  };

  return (
    <AccountLayout>
        <div className="text-center mb-10">

          <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.15] mb-2">
            Check your email
          </h1>
          <p className="text-[12px] text-steel leading-relaxed">
            We sent a 6-digit verification code to <span className="text-cobalt font-semibold">{email || 'your email'}</span>
          </p>
        </div>

        <form onSubmit={handleVerify} className="flex flex-col gap-6">
          {!emailParam && (
            <div>
              <label className="block text-[12px] font-semibold tracking-[0.06em] uppercase text-steel mb-1.5">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                className="w-full px-4 py-3 text-[14px] border border-bone-dark rounded-xl outline-none bg-white text-navy placeholder:text-steel-light focus:border-cobalt focus:ring-3 focus:ring-cobalt/15"
              />
            </div>
          )}

          <OtpInput otp={otp} setOtp={setOtp} otpRefs={otpRefs} />

          <button
            type="submit"
            disabled={submitting || otp.join('').length < 6}
            className="w-full inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all hover:bg-cobalt-hover disabled:opacity-45 disabled:pointer-events-none"
          >
            {submitting ? <><span className="inline-block w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" /> Verifying…</> : 'Verify Account'}
          </button>

          <p className="text-center text-[12px] text-steel">
            Didn&apos;t receive a code?{' '}
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0}
              className={`bg-transparent border-none font-semibold text-[12px] p-0 ${
                cooldown > 0 ? 'cursor-not-allowed text-steel-light' : 'cursor-pointer text-cobalt hover:underline'
              }`}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
            </button>
          </p>

          <div className="text-center">
            <Link href="/login" className="text-[12px] text-steel no-underline font-medium hover:text-navy">
              ← Back to sign in
            </Link>
          </div>
        </form>
    </AccountLayout>
  );
}

export default function VerifyOTP() {
  return (
    <Suspense fallback={<div className="bg-linen min-h-screen flex items-center justify-center"><div className="w-6 h-6 border-2 border-bone border-t-cobalt rounded-full animate-spin" /></div>}>
      <VerifyOTPContent />
    </Suspense>
  );
}
