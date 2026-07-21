import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';

import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'Evident — Evidence-Based Claim Verification',
    template: '%s | Evident',
  },
  description:
    'Evident is an AI-powered platform for evidence-based claim verification across live conversations, videos, podcasts, and transcripts.',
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
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>{children}</body>
    </html>
  );
}
