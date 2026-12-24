import React from 'react';

import AppHeader from './app-header';

/** Frame of every signed-in page. */
export default function AppPage({
  active,
  children,
}: {
  active: React.ComponentProps<typeof AppHeader>['active'];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col font-sans">
      <AppHeader active={active} />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">{children}</main>
      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 text-sm text-muted">
        Evident v2. Verdicts are written by an AI and can be wrong. Check the sources.
      </footer>
    </div>
  );
}
