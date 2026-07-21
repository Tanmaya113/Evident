import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Not Found',
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 text-white">
      <div className="text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-neutral-500">404</p>
        <h1 className="mt-2 text-4xl font-bold text-white">Page not found</h1>
        <p className="mt-4 text-neutral-400">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-lg bg-white px-6 py-3 text-sm font-medium text-neutral-950 transition hover:bg-neutral-200"
        >
          Return to Home
        </Link>
      </div>
    </main>
  );
}
