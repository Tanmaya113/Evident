import React from 'react';
import Link from 'next/link';

import { api } from '../lib/api';

import { Logo } from './ui';

const NAV = [
  { href: '/dashboard', label: 'Home' },
  { href: '/sessions', label: 'Sessions' },
  { href: '/settings', label: 'Settings' },
  { href: '/privacy', label: 'Privacy' },
] as const;

const ITEM = 'px-1 sm:px-3 py-2 rounded-lg text-sm font-semibold transition-colors';

/** Top bar shared by every signed-in page. */
export default function AppHeader({ active }: { active: (typeof NAV)[number]['href'] }) {
  const handleLogout = () => {
    api.logout();
    // Full page load, so no data of the previous user stays in memory
    window.location.assign('/login');
  };

  return (
    <header className="border-b border-line bg-page sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-x-2">
        <Link href="/dashboard" aria-label="Evident home">
          <Logo />
        </Link>
        <nav className="flex items-center sm:gap-1" aria-label="Main">
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === active ? 'page' : undefined}
              className={`${ITEM} ${href === '/dashboard' ? 'max-sm:hidden' : ''} ${
                href === active
                  ? 'text-pen underline decoration-2 underline-offset-8'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </Link>
          ))}
          <button
            type="button"
            onClick={handleLogout}
            className={`${ITEM} text-muted hover:text-danger whitespace-nowrap`}
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}
