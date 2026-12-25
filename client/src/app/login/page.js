'use client';

import AccountLayout from '../../components/AccountLayout';
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext.js';
import toast from '../../components/Toaster.js';

/* ─── OTP Input ──────────────────────────────────────────────────────────── */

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
      } else {
        const n = [...otp]; n[index] = ''; setOtp(n);
      }
    }
    if (e.key === 'ArrowLeft' && index > 0) otpRefs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < 5) otpRefs.current[index + 1]?.focus();
  };

  return (
    <div className="flex gap-2.5 justify-center">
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
          placeholder=""
          autoFocus={i === 0}
          id={`otp-digit-${i}`}
        />
      ))}
    </div>
  );
}

/* ─── Login Page ─────────────────────────────────────────────────────────── */

export default function Login() {
  const { login, verifyOTP, resendOTP, isAuthenticated } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState('login'); // 'login' | 'otp'
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (isAuthenticated) router.push('/dashboard');
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Missing fields', 'Please fill in your email and password.'); return; }
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);
    if (res.success) {
      toast.success('Welcome back.', 'Taking you to your dashboard...');
      router.push('/dashboard');
    } else if (res.requiresOTP) {
      setStep('otp'); setCooldown(60);
      toast.info('Code sent', 'Check your inbox for the verification code.');
    } else {
      toast.error('Sign in failed', res.message || 'Invalid credentials.');
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) { toast.error('Incomplete code', 'Please enter all 6 digits.'); return; }
    setSubmitting(true);
    const res = await verifyOTP(email, code);
    setSubmitting(false);
    if (res.success) {
      toast.success('Verified.', 'Signing you in...');
      router.push('/dashboard');
    } else {
      toast.error('Incorrect code', res.message || 'Please try again.');
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    const res = await resendOTP(email, 'verification');
    if (res.success) { setCooldown(60); toast.success('Code resent', 'Check your inbox.'); }
    else toast.error('Failed to resend', res.message);
  };

  return (
    <AccountLayout>
          {step === 'login' ? (
            <div className="animate-[fade-up_0.5s_cubic-bezier(0.16,1,0.3,1)_both]">

              <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.15] mb-2">
                Sign in
              </h1>
              <p className="text-[14px] text-steel mb-10">
                No account yet?{' '}
                <Link href="/register" className="text-cobalt font-semibold no-underline hover:underline">
                  Create one free
                </Link>
              </p>

              <form onSubmit={handleLogin} className="flex flex-col gap-4.5">
                <div className="flex flex-col mb-1">
                  <label className="block text-[12px] font-semibold tracking-[0.05em] uppercase text-steel mb-1.5" htmlFor="login-email">
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 text-[14px] text-navy bg-white border border-bone-dark rounded-xl outline-none transition-all placeholder:text-steel-light hover:border-mist focus:border-cobalt focus:ring-3 focus:ring-cobalt/15"
                    placeholder="you@company.com"
                    required
                    autoComplete="email"
                  />
                </div>

                <div className="flex flex-col mb-1">
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[12px] font-semibold tracking-[0.05em] uppercase text-steel m-0" htmlFor="login-password">
                      Password
                    </label>
                    <Link href="/forgot-password" className="text-[12px] text-cobalt font-semibold no-underline hover:underline">
                      Forgot?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-4 pr-11 py-3 text-[14px] text-navy bg-white border border-bone-dark rounded-xl outline-none transition-all placeholder:text-steel-light hover:border-mist focus:border-cobalt focus:ring-3 focus:ring-cobalt/15"
                      placeholder="Your password"
                      required
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer text-steel-light p-1 flex items-center transition-colors duration-150 hover:text-navy"
                    >
                      {showPassword ? (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M1 8C1 8 3.5 3 8 3C12.5 3 15 8 15 8C15 8 12.5 13 8 13C3.5 13 1 8 1 8Z" stroke="currentColor" strokeWidth="1.3"/><circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.3"/><path d="M2 2L14 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M1 8C1 8 3.5 3 8 3C12.5 3 15 8 15 8C15 8 12.5 13 8 13C3.5 13 1 8 1 8Z" stroke="currentColor" strokeWidth="1.3"/><circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.3"/></svg>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  id="login-submit"
                  disabled={submitting}
                  className="w-full mt-1.5 inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all duration-200 hover:bg-cobalt-hover hover:-translate-y-px shadow-sm disabled:opacity-45 disabled:pointer-events-none"
                >
                  {submitting ? (
                    <><span className="inline-block w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" /> Signing in…</>
                  ) : 'Sign in'}
                </button>
              </form>
            </div>
          ) : (
            /* ── OTP Step ── */
            <div className="animate-[fade-up_0.5s_cubic-bezier(0.16,1,0.3,1)_both]">
              <button
                onClick={() => { setStep('login'); setOtp(['','','','','','']); }}
                className="inline-flex items-center gap-1.5 text-[12px] text-steel bg-transparent border-none cursor-pointer mb-10 font-medium p-0 transition-colors duration-150 hover:text-navy"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 2L4 7L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                Back to sign in
              </button>

              <div className="text-center mb-10">
                <div className="w-[52px] h-[52px] rounded-2xl bg-cobalt-light border border-cobalt-pale flex items-center justify-center mx-auto mb-6">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="var(--cobalt)" strokeWidth="1.5" strokeLinejoin="round"/><path d="M22 6L12 13L2 6" stroke="var(--cobalt)" strokeWidth="1.5" strokeLinecap="round"/></svg>
                </div>
                <h1 className="font-display text-[30px] font-normal text-navy mb-2 tracking-[-0.015em]">
                  Check your inbox
                </h1>
                <p className="text-[14px] text-steel leading-relaxed">
                  We sent a 6-digit code to{' '}
                  <span className="font-semibold text-navy">{email}</span>
                </p>
              </div>

              <form onSubmit={handleVerifyOTP} className="flex flex-col gap-6">
                <OtpInput otp={otp} setOtp={setOtp} otpRefs={otpRefs} />

                <button
                  type="submit"
                  id="otp-submit"
                  disabled={submitting || otp.join('').length < 6}
                  className="w-full inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all duration-200 hover:bg-cobalt-hover disabled:opacity-45 disabled:pointer-events-none"
                >
                  {submitting ? (
                    <><span className="inline-block w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" /> Verifying…</>
                  ) : 'Verify code'}
                </button>

                <p className="text-center text-[12px] text-steel">
                  Didn&apos;t receive it?{' '}
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldown > 0}
                    className={`bg-transparent border-none font-semibold text-[12px] p-0 transition-opacity duration-150 ${
                      cooldown > 0 ? 'cursor-not-allowed text-steel-light' : 'cursor-pointer text-cobalt hover:underline'
                    }`}
                    id="otp-resend"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                  </button>
                </p>
              </form>
            </div>
          )}
    </AccountLayout>
  );
}
