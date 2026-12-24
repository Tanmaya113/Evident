import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { button, h1 } from '../components/ui';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center font-sans">
      <h1 className={h1}>Page not found</h1>
      <p className="text-muted">It does not exist or has been moved.</p>
      <Link href="/" className={button.primary}>
        Go to the home page
      </Link>
    </main>
  );
}
