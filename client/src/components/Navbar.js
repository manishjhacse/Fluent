'use client';

import NextImage from 'next/image';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext.js';

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M2.5 5H15.5M2.5 9H15.5M2.5 13H15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M2 2L16 16M16 2L2 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

export default function Navbar() {
  const { isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = event => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);

  return (
    <header
      id="main-nav"
      className={`fixed top-0 left-0 right-0 z-[100] h-16 flex items-center backdrop-blur-xl transition-all duration-200 ${
        scrolled
          ? 'bg-linen/95 border-b border-bone shadow-sm'
          : 'bg-linen/90 border-b border-transparent'
      }`}
    >
      <div className="max-w-[1140px] mx-auto w-full px-6 md:px-8 flex items-center justify-between gap-6">
        {/* Wordmark */}
        <Link href="/" id="nav-wordmark" className="inline-flex items-center no-underline shrink-0">
          <NextImage width={960} height={288} src="/logo.png" alt="Fluent" className="h-8 w-auto object-contain" />
        </Link>

        {/* Desktop Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1"
        >
          {[
            { href: '/#how-it-works', label: 'How it works' },
            { href: '/#pricing', label: 'Pricing' },
            { href: '/#faq', label: 'FAQ' },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="px-3 py-1.5 text-[14px] font-medium text-navy-80 no-underline rounded-lg transition-colors duration-150 hover:text-navy hover:bg-surface-3"
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* CTA group */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              id="nav-dashboard-cta"
              className="inline-flex items-center justify-center px-3.5 py-2 text-[12px] font-semibold rounded-lg bg-cobalt text-white border border-cobalt no-underline transition-all duration-200 hover:bg-cobalt-hover hover:-translate-y-px shadow-sm"
            >
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                id="nav-login-link"
                className="hidden md:inline-block px-3.5 py-1.5 text-[14px] font-medium text-navy-80 no-underline rounded-lg transition-colors duration-150 hover:text-navy"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                id="nav-register-cta"
                className="inline-flex items-center justify-center px-3.5 py-2 text-[12px] font-semibold rounded-lg bg-cobalt text-white border border-cobalt no-underline transition-all duration-200 hover:bg-cobalt-hover hover:-translate-y-px shadow-sm"
              >
                Get started free
              </Link>
            </>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex md:hidden p-1.5 bg-transparent border-none cursor-pointer text-navy rounded-lg hover:bg-surface-3"
            aria-expanded={menuOpen}
            aria-label="Toggle menu"
            id="nav-mobile-toggle"
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div
          id="mobile-menu"
          className="absolute top-full left-0 right-0 md:hidden max-h-[calc(100dvh-68px)] overflow-y-auto bg-white border-b border-bone p-4 flex flex-col gap-1 shadow-md animate-[fade-down_0.22s_cubic-bezier(0.16,1,0.3,1)]"
        >
          {[
            { href: '/#how-it-works', label: 'How it works' },
            { href: '/#pricing', label: 'Pricing' },
            { href: '/#faq', label: 'FAQ' },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className="px-4 py-3 rounded-xl text-[14px] font-medium text-navy no-underline hover:bg-surface-3"
            >
              {label}
            </Link>
          ))}
          {!isAuthenticated && <div className="border-t border-bone mt-2 pt-3 flex flex-col gap-2">
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center justify-center px-5 py-2.5 text-[14px] font-semibold rounded-xl bg-white text-navy border border-bone-dark no-underline hover:bg-alabaster"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center justify-center px-5 py-2.5 text-[14px] font-semibold rounded-xl bg-cobalt text-white border border-cobalt no-underline hover:bg-cobalt-hover"
            >
              Get started free
            </Link>
          </div>}
        </div>
      )}
    </header>
  );
}
