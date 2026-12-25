'use client';

import AccountLayout from '../../components/AccountLayout';
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
          id={`fp-otp-${i}`}
        />
      ))}
    </div>
  );
}

export default function ForgotPassword() {
  const { forgotPassword, resetPassword } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!email) return toast.error('Email required', 'Please enter your email address.');
    setSubmitting(true);
    const res = await forgotPassword(email);
    setSubmitting(false);
    if (res.success) {
      setStep('otp');
      setCooldown(60);
      toast.success('Code sent', 'Check your inbox for the reset code.');
    } else {
      toast.error('Failed to send code', res.message || 'Check your email address.');
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) return toast.error('Incomplete code', 'Please enter all 6 digits.');
    if (newPassword.length < 8) return toast.error('Password too short', 'Password must be at least 8 characters.');
    setSubmitting(true);
    const res = await resetPassword(email, code, newPassword);
    setSubmitting(false);
    if (res.success) {
      toast.success('Password reset!', 'You can now sign in with your new password.');
      router.push('/login');
    } else {
      toast.error('Reset failed', res.message || 'Please verify code and try again.');
    }
  };

  if (step === 'email') {
    return (
      <AccountLayout>
        <div className="text-center mb-8">
          <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.15] mb-2">
            Forgot password?
          </h1>
          <p className="text-[12px] text-steel leading-relaxed">
            Enter your account email and we&apos;ll send you a 6-digit verification code.
          </p>
        </div>

        <form onSubmit={handleSendOTP} className="flex flex-col gap-5">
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
              id="fp-email"
              className="w-full px-4 py-3 text-[14px] border border-bone-dark rounded-xl outline-none bg-white text-navy placeholder:text-steel-light focus:border-cobalt focus:ring-3 focus:ring-cobalt/15"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all hover:bg-cobalt-hover disabled:opacity-45 disabled:pointer-events-none"
          >
            {submitting ? <><span className="inline-block w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" /> Sending…</> : 'Send reset code'}
          </button>

          <div className="text-center">
            <Link href="/login" className="text-[12px] text-steel no-underline font-medium hover:text-navy">
              ← Back to sign in
            </Link>
          </div>
        </form>
      </AccountLayout>
    );
  }

  return (
    <AccountLayout>
      <div className="text-center mb-8">
        <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.15] mb-2">
          Set new password
        </h1>
        <p className="text-[12px] text-steel leading-relaxed">
          Enter the code sent to <span className="text-cobalt font-semibold">{email}</span>
        </p>
      </div>

      <form onSubmit={handleReset} className="flex flex-col gap-6">
        <OtpInput otp={otp} setOtp={setOtp} otpRefs={otpRefs} />

        <div>
          <label className="block text-[12px] font-semibold tracking-[0.06em] uppercase text-steel mb-1.5">
            New password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
              id="fp-new-password"
              className="w-full pl-4 pr-12 py-3 text-[14px] border border-bone-dark rounded-xl outline-none bg-white text-navy placeholder:text-steel-light focus:border-cobalt focus:ring-3 focus:ring-cobalt/15"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 bg-transparent border-none text-steel-light hover:text-navy cursor-pointer p-0 text-xs font-medium"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || otp.join('').length < 6 || newPassword.length < 8}
          className="w-full inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all hover:bg-cobalt-hover disabled:opacity-45 disabled:pointer-events-none"
        >
          {submitting ? <><span className="inline-block w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" /> Resetting…</> : 'Update password'}
        </button>

        <p className="text-center text-[12px] text-steel">
          Didn&apos;t receive code?{' '}
          <button
            type="button"
            onClick={async () => {
              if (cooldown > 0) return;
              const res = await forgotPassword(email);
              if (res.success) { setCooldown(60); toast.success('New code sent'); }
            }}
            disabled={cooldown > 0}
            className={`bg-transparent border-none font-semibold text-[12px] p-0 ${
              cooldown > 0 ? 'cursor-not-allowed text-steel-light' : 'cursor-pointer text-cobalt hover:underline'
            }`}
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
          </button>
        </p>
      </form>
    </AccountLayout>
  );
}
