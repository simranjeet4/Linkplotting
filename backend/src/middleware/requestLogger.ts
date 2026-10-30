import morgan, { StreamOptions } from 'morgan';
import { Request, Response } from 'express';
import { logger, morganStream } from '../utils/logger.js';
import { config } from '../config/index.js';

// Custom morgan token for authenticated user ID if present
morgan.token('user-id', (req: Request) => {
  const authReq = req as Request & { user?: { id: string } };
  return authReq.user ? `[User:${authReq.user.id}]` : '[Anon]';
});

// Custom morgan token for organization ID if present
morgan.token('org-id', (req: Request) => {
  const authReq = req as Request & { organization?: { id: string } };
  return authReq.organization ? `[Org:${authReq.organization.id}]` : '';
});

// Development concise format vs Production structured format
const devFormat = ':method :url :status :response-time ms - :user-id :org-id';
const prodFormat = ':remote-addr :method :url :status :res[content-length] - :response-time ms :user-id :org-id ":user-agent"';

const stream: StreamOptions = morganStream;

export const requestLogger = morgan(config.isDevelopment ? devFormat : prodFormat, {
  stream,
  skip: (req: Request) => {
    // Optionally skip logging health check endpoints
    return req.url === '/health' || req.url === '/api/v1/health';
  },
});

export default requestLogger;
