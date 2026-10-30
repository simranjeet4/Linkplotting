import express from 'express';
import 'express-async-errors';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/index';
import { logger } from './utils/logger';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimiter';
import { sendSuccess } from './utils/apiResponse';
import { prisma } from './config/prisma';
import { redis, closeRedis } from './config/redis';
import { closeQueues } from './config/queue';
import routes from './routes';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (config.corsOrigins.includes(origin) || config.isDevelopment) {
        return callback(null, true);
      }
      return callback(new Error('CORS policy: Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-organization-id'],
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);
app.use('/api', apiLimiter);

app.get('/health', async (req, res) => {
  let dbStatus = 'ok';
  let redisStatus = 'ok';
  try { await prisma.$queryRaw`SELECT 1`; } catch { dbStatus = 'error'; }
  try { const pong = await redis.ping(); if (pong !== 'PONG') redisStatus = 'error'; } catch { redisStatus = 'error'; }
  const overallStatus = dbStatus === 'ok' && redisStatus === 'ok' ? 'ok' : 'degraded';
  sendSuccess(res, { status: overallStatus, timestamp: new Date().toISOString(), services: { database: dbStatus, redis: redisStatus }, uptime: process.uptime(), environment: config.env });
});

// Mount all API v1 Routes
app.use('/api/v1', routes);

app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: `Resource not found: ${req.method} ${req.originalUrl}`, error: { code: 'NOT_FOUND' } });
});

app.use(errorHandler);

const server = app.listen(config.port, () => {
  logger.info(`Softdeviser LinkPlotting backend listening on http://localhost:${config.port} [${config.env}]`);
});

const shutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Gracefully terminating server...`);
  server.close(async () => {
    try { await closeQueues(); } catch {}
    try { await closeRedis(); } catch {}
    try { await prisma.$disconnect(); } catch {}
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export default app;
