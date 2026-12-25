'use client';

import React, { useEffect } from 'react';
import Navbar from '../components/Navbar.js';
import Footer from '../components/Footer.js';

export default function ErrorBoundary({ error, reset }) {
  useEffect(() => {
    console.error('Captured Application Error Boundary:', error);
  }, [error]);

  return (
    <div className="bg-linen min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center pt-24 pb-16 px-6">
        <div className="bg-white border border-bone rounded-3xl max-w-[480px] w-full px-5 sm:px-8 py-10 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-error-light border border-error-pale flex items-center justify-center mx-auto mb-6 text-error">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M12 8V12M12 16H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>

          <h1 className="font-display text-[30px] font-normal text-navy tracking-[-0.015em] mb-2">
            Something went wrong
          </h1>

          <p className="text-[12px] text-steel leading-relaxed mb-8">
            An unexpected application error occurred. Click below to reset your session.
          </p>

          <button
            onClick={() => reset()}
            className="inline-flex items-center justify-center px-5 py-2.5 text-[14px] font-semibold rounded-xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all hover:bg-cobalt-hover"
          >
            Reset Session
          </button>
        </div>
      </main>

      <Footer />
    </div>
  );
}
