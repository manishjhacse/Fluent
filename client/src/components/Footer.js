'use client';

import NextImage from 'next/image';
import React from 'react';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="site-footer bg-navy text-white/60 px-6 md:px-8 pt-16 pb-10">
      <div className="max-w-[1140px] mx-auto">
        {/* Top */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[1.5fr_repeat(3,1fr)] gap-10 mb-12">
          {/* Brand */}
          <div>
            <div className="flex items-center mb-3.5">
              <NextImage width={960} height={288} src="/logo.png" alt="Fluent" className="h-8 w-auto object-contain" />
            </div>
            <p className="text-[14px] leading-relaxed max-w-[240px] text-white/60">
              Practice interviews and review your answers at your own pace.
            </p>
          </div>

          {/* Product */}
          <div>
            <p className="text-[12px] font-bold tracking-[0.08em] uppercase text-white/40 mb-4">
              Product
            </p>
            {[
              { href: '/#how-it-works', label: 'How it works' },
              { href: '/#pricing', label: 'Pricing' },
              { href: '/dashboard', label: 'Dashboard' },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="block text-[14px] text-white/60 no-underline mb-2.5 transition-colors duration-150 hover:text-white"
              >
                {label}
              </Link>
            ))}
          </div>

          {/* Legal */}
          <div>
            <p className="text-[12px] font-bold tracking-[0.08em] uppercase text-white/40 mb-4">
              Legal
            </p>
            {[
              { href: '/privacy', label: 'Privacy Policy' },
              { href: '/terms', label: 'Terms of Service' },
              { href: '/refund', label: 'Refund Policy' },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="block text-[14px] text-white/60 no-underline mb-2.5 transition-colors duration-150 hover:text-white"
              >
                {label}
              </Link>
            ))}
          </div>

          {/* Account */}
          <div>
            <p className="text-[12px] font-bold tracking-[0.08em] uppercase text-white/40 mb-4">
              Account
            </p>
            {[
              { href: '/login', label: 'Sign in' },
              { href: '/register', label: 'Create account' },
              { href: '/forgot-password', label: 'Reset password' },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="block text-[14px] text-white/60 no-underline mb-2.5 transition-colors duration-150 hover:text-white"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-white/10 pt-7 flex justify-between items-center flex-wrap gap-4 text-[12px]">
          <p className="m-0">
            © {new Date().getFullYear()} Fluent Interview Intelligence. All rights reserved.
          </p>
          <p className="text-[12px] m-0">
            <a href="mailto:jhamanish.cse25@gmail.com" className="hover:text-white">jhamanish.cse25@gmail.com</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
