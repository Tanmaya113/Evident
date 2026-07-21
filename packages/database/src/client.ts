import { PrismaClient } from '@prisma/client';

/**
 * Prisma client singleton for the Evident platform.
 *
 * Follows the recommended singleton pattern to prevent exhausting database
 * connection limits in development (Next.js hot-reload creates new modules).
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env['NODE_ENV'] === 'development' ? ['query', 'warn', 'error'] : ['warn', 'error'],
  });

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.prisma = prisma;
}

export type { PrismaClient } from '@prisma/client';
export { Prisma } from '@prisma/client';
