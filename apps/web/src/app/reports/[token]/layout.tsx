import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shared report',
  // A link given to a few people should not turn up in search results
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
