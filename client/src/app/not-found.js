'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar.js';
import Footer from '../components/Footer.js';

export default function NotFound() {
  return (
    <div className="bg-linen min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center pt-24 pb-16 px-6">
        <div className="bg-white border border-bone rounded-3xl max-w-[480px] w-full px-5 sm:px-8 py-10 text-center shadow-sm">
          <p className="font-display text-[96px] font-normal text-cobalt leading-none mb-4">
            404
          </p>

          <h1 className="font-display text-[30px] font-normal text-navy tracking-[-0.015em] mb-2">
            Page Not Found
          </h1>

          <p className="text-[12px] text-steel leading-relaxed mb-8">
            The path you are looking for has been moved or doesn&apos;t exist. Let&apos;s get you back on track to practicing interviews.
          </p>

          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center px-5 py-2.5 text-[14px] font-semibold rounded-xl bg-cobalt text-white border border-cobalt no-underline transition-all hover:bg-cobalt-hover"
            >
              Go to Dashboard
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center px-5 py-2.5 text-[14px] font-semibold rounded-xl bg-white text-navy border border-bone-dark no-underline transition-all hover:bg-alabaster"
            >
              Go Home
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
