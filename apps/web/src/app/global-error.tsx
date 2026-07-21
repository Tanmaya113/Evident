'use client';

/**
 * Global error boundary for the Next.js App Router.
 * Must be a Client Component — it catches runtime errors in the app.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 text-white">
        <div className="text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-red-500">Error</p>
          <h1 className="mt-2 text-4xl font-bold text-white">Something went wrong</h1>
          <p className="mt-4 text-neutral-400">
            {error.digest !== null ? `Error ID: ${error.digest}` : 'An unexpected error occurred.'}
          </p>
          <button
            onClick={reset}
            className="mt-8 inline-block rounded-lg bg-white px-6 py-3 text-sm font-medium text-neutral-950 transition hover:bg-neutral-200"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
