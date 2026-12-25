'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, CirclePlay, FileText, BarChart3, Trophy, Bell,
  Wallet, UserRound, ShieldCheck, LogOut, Ellipsis, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const primary = [
  ['/dashboard', 'Overview', LayoutDashboard, 'Home'],
  ['/dashboard/interview-setup', 'New session', CirclePlay, 'Practice'],
  ['/dashboard/resume', 'Resume', FileText],
  ['/reports', 'Reports', BarChart3],
];
const secondary = [
  ['/dashboard/leaderboard', 'Leaderboard', Trophy],
  ['/dashboard/notifications', 'Notifications', Bell],
  ['/dashboard/billing', 'Billing', Wallet],
  ['/dashboard/profile', 'Profile', UserRound],
];

export default function CommandRail() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, subscription, notifCount, logout } = useAuth();
  const more = useRef(null);
  const items = user?.role === 'admin' ? [...secondary, ['/admin', 'Admin', ShieldCheck]] : secondary;
  const active = href => pathname === href || (href === '/reports' && pathname.startsWith('/reports/'));
  const initials = user?.name?.trim().split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase();

  function item([href, label, Icon, short], mobile = false) {
    const count = href === '/dashboard/notifications' && notifCount > 0;
    return (
      <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} title={label}
        className="rail-link" onClick={() => more.current?.close()}>
        <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
        <span>{mobile && short ? short : label}</span>
        {count && <b>{notifCount}</b>}
      </Link>
    );
  }

  const exit = (
    <button type="button" className="rail-link" title="Sign out" onClick={async () => {
      more.current?.close();
      await logout();
      router.push('/login');
    }}>
      <LogOut size={19} strokeWidth={1.8} /><span>Sign out</span>
    </button>
  );

  return (
    <>
      <nav className="rail no-print" aria-label="Workspace">
        <Link href="/" className="rail-logo" aria-label="Fluent home">
          <Image width={960} height={288} src="/logo.png" alt="Fluent" />
        </Link>
        <div>{primary.map(entry => item(entry))}</div>
        <div className="rail-secondary">{items.map(entry => item(entry))}</div>
        <div className="rail-account">
          {exit}
          <Link href="/dashboard/profile" className="rail-member" title={user?.name}>
            <b>{initials || 'V'}</b>
            <span>{user?.name}<small>{subscription?.creditsRemaining ?? 0} credits left</small></span>
          </Link>
        </div>
      </nav>
      <nav className="mobile-dock no-print" aria-label="Workspace">
        {primary.map(entry => item(entry, true))}
        <button type="button" className={items.some(([href]) => active(href)) ? 'rail-link current' : 'rail-link'}
          aria-haspopup="dialog" onClick={() => more.current?.showModal()}>
          <Ellipsis size={20} /><span>More</span>{notifCount > 0 && <i />}
        </button>
      </nav>
      <dialog className="rail-menu no-print" aria-label="More options" ref={more}
        onClick={e => { if (e.target === more.current) more.current.close(); }}>
        <div>
          <header>More<button aria-label="Close menu" onClick={() => more.current.close()}><X size={20} /></button></header>
          {items.map(entry => item(entry))}
          {exit}
        </div>
      </dialog>
    </>
  );
}
