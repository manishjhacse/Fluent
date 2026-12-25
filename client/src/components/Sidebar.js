'use client';

import NextImage from 'next/image';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext.js';

function GridIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><rect x="9" y="1.5" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><rect x="1.5" y="9" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><rect x="9" y="9" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.3"/></svg>;
}

function PlayIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5 3.5L13 8L5 12.5V3.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>;
}

function FileIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 1.5H9L12.5 5V14.5H4V1.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/><path d="M9 1.5V5H12.5" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/><path d="M6 8.5H10M6 11H9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>;
}

function UserIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="5.5" r="3" stroke="currentColor" strokeWidth="1.3"/><path d="M2 14.5C2 11.74 4.69 9.5 8 9.5C11.31 9.5 14 11.74 14 14.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>;
}

function CreditCardIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M1.5 6.5H14.5" stroke="currentColor" strokeWidth="1.3"/><rect x="3.5" y="9" width="3" height="1.5" rx="0.5" fill="currentColor" opacity="0.5"/></svg>;
}

function BellIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1.5C5.52 1.5 3.5 3.52 3.5 6V9.5L2 11H14L12.5 9.5V6C12.5 3.52 10.48 1.5 8 1.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/><path d="M6.5 11.5C6.5 12.33 7.17 13 8 13C8.83 13 9.5 12.33 9.5 11.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>;
}

function TrophyIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 10.5C5.52 10.5 3.5 8.48 3.5 6V2.5H12.5V6C12.5 8.48 10.48 10.5 8 10.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/><path d="M3.5 4.5H1.5C1.5 6.43 2.8 8.06 4.5 8.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><path d="M12.5 4.5H14.5C14.5 6.43 13.2 8.06 11.5 8.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><path d="M8 10.5V13M5.5 13.5H10.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>;
}

const NAV_ITEMS = [
  { href: '/dashboard', icon: GridIcon, label: 'Overview', exact: true },
  { href: '/dashboard/interview-setup', icon: PlayIcon, label: 'New Session' },
  { href: '/dashboard/resume', icon: FileIcon, label: 'Resume' },
  { href: '/dashboard/leaderboard', icon: TrophyIcon, label: 'Leaderboard' },
];

const BOTTOM_NAV_ITEMS = [
  { href: '/dashboard/notifications', icon: BellIcon, label: 'Notifications' },
  { href: '/dashboard/billing', icon: CreditCardIcon, label: 'Billing' },
  { href: '/dashboard/profile', icon: UserIcon, label: 'Profile' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, subscription, notifCount } = useAuth();

  const isActive = (href, exact = false) => {
    if (exact) return pathname === href;
    return pathname === href || pathname?.startsWith(href + '/');
  };

  return (
    <aside className="w-full max-w-60 h-dvh bg-white border-r border-bone flex flex-col shrink-0">
      {/* Logo area */}
      <div className="px-4 py-5 border-b border-bone flex items-center">
        <NextImage width={960} height={288} src="/logo.png" alt="Fluent" className="h-7 w-auto object-contain" />
      </div>

      {/* Main nav */}
      <div className="flex-1 flex flex-col p-3 overflow-y-auto">
        <div className="mb-6">
          <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-steel-light px-3.5 mb-1.5">
            Workspace
          </p>
          {NAV_ITEMS.map(({ href, icon: NavIcon, label, exact }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-[14px] font-medium no-underline mb-0.5 transition-colors ${
                isActive(href, exact)
                  ? 'bg-cobalt-light text-cobalt font-semibold'
                  : 'text-steel hover:bg-surface-3 hover:text-navy'
              }`}
            >
              <NavIcon />
              {label}
            </Link>
          ))}
        </div>

        <div className="mt-auto">
          <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-steel-light px-3.5 mb-1.5">
            Account
          </p>
          {BOTTOM_NAV_ITEMS.map(({ href, icon: NavIcon, label }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-[14px] font-medium no-underline mb-0.5 transition-colors ${
                isActive(href)
                  ? 'bg-cobalt-light text-cobalt font-semibold'
                  : 'text-steel hover:bg-surface-3 hover:text-navy'
              }`}
            >
              <NavIcon />
              {label}
              {href === '/dashboard/notifications' && notifCount > 0 && (
                <span className="ml-auto text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale">
                  {notifCount}
                </span>
              )}
            </Link>
          ))}
        </div>
      </div>

      {/* User + credits footer */}
      <div className="p-3 border-t border-bone shrink-0">
        {user && (
          <div className="px-3 py-2.5 rounded-xl bg-surface-3 border border-bone">
            <p className="text-[12px] font-semibold text-navy leading-snug mb-1">
              {user.name?.split(' ')[0]}
            </p>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale capitalize">
                Balance
              </span>
              <span className="font-mono text-[11px] text-steel">
                {subscription?.credits ?? subscription?.creditsRemaining ?? 0} credits
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
