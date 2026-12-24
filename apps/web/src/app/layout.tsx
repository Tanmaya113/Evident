import type { Metadata } from 'next';
import { Schibsted_Grotesk } from 'next/font/google';

import { THEME_SCRIPT } from '../lib/theme';

import './globals.css';

const schibsted = Schibsted_Grotesk({ variable: '--font-schibsted', subsets: ['latin'] });

export const metadata: Metadata = {
  title: {
    default: 'Evident v2: check claims against real sources',
    template: '%s | Evident',
  },
  description:
    'Evident finds the factual claims in a debate, podcast, video or article and tells you which ones hold up, and why.',
  keywords: ['fact-checking', 'claim verification', 'AI', 'evidence', 'debate'],
  authors: [{ name: 'Tanmaya Raghuwanshi' }],
  robots: {
    index: process.env['NODE_ENV'] === 'production',
    follow: process.env['NODE_ENV'] === 'production',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className={`${schibsted.variable} antialiased`}>{children}</body>
    </html>
  );
}
