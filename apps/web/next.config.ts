import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Enable React strict mode for better development-time warnings
  reactStrictMode: true,

  // Standalone output for Docker deployments
  ...(process.env['BUILD_STANDALONE'] === 'true' ? { output: 'standalone' } : {}),

  // Transpile workspace packages
  transpilePackages: ['@evident/ui', '@evident/shared', '@evident/config'],

  // Enforce strict ESLint during builds
  eslint: {
    ignoreDuringBuilds: false,
  },

  // Enforce TypeScript during builds
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
