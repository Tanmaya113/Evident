'use client';

import React from 'react';

import { button, h1 } from '../components/ui';

import './globals.css';

/** Shown when a page crashes. It replaces the root layout, hence the html tag. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center font-sans">
        <h1 className={h1}>Something went wrong</h1>
        <p className="text-muted">
          This page stopped working. Your saved sessions are not affected.
        </p>
        {error.digest && <p className="text-sm text-muted">Error ID: {error.digest}</p>}
        <button type="button" onClick={reset} className={button.primary}>
          Try again
        </button>
      </body>
    </html>
  );
}
