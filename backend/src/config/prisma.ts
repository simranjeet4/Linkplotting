import { PrismaClient } from '@prisma/client';
import { config } from './index.js';
import { logger } from '../utils/logger';

// Prevent multiple instances of Prisma Client in development hot reloading
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined; isPrismaOnline?: boolean };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: config.isDevelopment ? [{ emit: 'stdout', level: 'error' }] : [{ emit: 'stdout', level: 'error' }],
  });

if (config.isDevelopment) {
  globalForPrisma.prisma = prisma;
}

export let isPrismaOnline = false;

// Fast connection check at boot
export const checkDatabaseHealth = async (): Promise<boolean> => {
  try {
    // Quick test with 1 second timeout
    const testPromise = prisma.$queryRaw`SELECT 1`;
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Prisma timeout')), 1000));
    await Promise.race([testPromise, timeoutPromise]);
    isPrismaOnline = true;
    logger.info('[Prisma] Connected to primary PostgreSQL database');
    return true;
  } catch (err: any) {
    isPrismaOnline = false;
    logger.info('[Prisma] Primary PostgreSQL offline or not reachable. Operating in high-speed persistent dbStore mode.');
    return false;
  }
};

// Initial non-blocking check
checkDatabaseHealth().catch(() => {
  isPrismaOnline = false;
});

// Disconnect gracefully on process termination
const cleanupPrisma = async () => {
  try {
    await prisma.$disconnect();
  } catch {}
};

process.on('beforeExit', cleanupPrisma);
process.on('SIGINT', cleanupPrisma);
process.on('SIGTERM', cleanupPrisma);

export default prisma;
