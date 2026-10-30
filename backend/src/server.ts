import { app } from './app';
import { config } from './config';
import { logger } from './utils/logger';
import { prisma } from './config/prisma';
import { redis } from './config/redis';
import { discoveryWorker } from './workers/discovery.worker';
import { monitoringWorker } from './workers/monitoring.worker';

const PORT = config.port || 3001;

async function startServer() {
  try {
    // 1. Test Database connection
    await prisma.$connect();
    logger.info('Connected to PostgreSQL database successfully.');

    // 2. Initialize Background Workers
    logger.info(`Initialized BullMQ Workers: ${discoveryWorker.name}, ${monitoringWorker.name}`);

    // 3. Start Express HTTP Server
    const server = app.listen(PORT, () => {
      logger.info(`Softdeviser LinkPlotting Backend API running in ${config.NODE_ENV} mode on port ${PORT}`);
      logger.info(`Health check available at http://localhost:${PORT}/api/v1/health`);
    });

    // Graceful Shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}. Shutting down gracefully...`);

      server.close(async () => {
        logger.info('HTTP server closed.');

        try {
          await discoveryWorker.close();
          await monitoringWorker.close();
          logger.info('BullMQ workers closed.');

          await redis.quit();
          logger.info('Redis connection closed.');

          await prisma.$disconnect();
          logger.info('Database connection closed.');

          process.exit(0);
        } catch (err: any) {
          logger.error(`Error during graceful shutdown: ${err.message}`);
          process.exit(1);
        }
      });

      // Force shutdown after 10 seconds timeout
      setTimeout(() => {
        logger.error('Graceful shutdown timeout exceeded. Forcing exit.');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (err: any) {
    logger.error(`Fatal error starting server: ${err.message}`, err);
    process.exit(1);
  }
}

startServer();
