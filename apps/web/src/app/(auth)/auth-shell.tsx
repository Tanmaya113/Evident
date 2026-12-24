'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { button, h1, Logo, Notice } from '../../components/ui';
import { auth } from '../../lib/api';
import { errorText } from '../../lib/errors';

/** Layout and form handling shared by the login and register pages. */
export default function AuthShell({
  title,
  submitLabel,
  onSubmit,
  children,
  footer,
}: {
  title: string;
  submitLabel: string;
  /** Signs the user in; a thrown error is shown above the form. */
  onSubmit: () => Promise<void>;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Until React runs, submitting would reload the page and lose what was typed
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  // Already signed in: an expired token sends the user straight back here
  useEffect(() => {
    if (auth.getToken()) router.replace('/dashboard');
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit();
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(errorText(err, 'Something went wrong. Try again.'));
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-10 px-4 py-12 font-sans">
      <Link href="/" aria-label="Evident home">
        <Logo />
      </Link>
      <div className="w-full max-w-sm space-y-6">
        <h1 className={h1}>{title}</h1>
        {error && <Notice tone="error">{error}</Notice>}
        <form onSubmit={handleSubmit}>
          <fieldset disabled={!ready || submitting} className="space-y-4">
            {children}
            <button type="submit" className={`${button.primary} w-full`}>
              {submitting ? 'Please wait…' : submitLabel}
            </button>
          </fieldset>
        </form>
        <p className="text-sm text-muted">{footer}</p>
      </div>
    </main>
  );
}
