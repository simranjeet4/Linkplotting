import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError, sendError } from '../utils/apiResponse';
import { logger } from '../utils/logger';
import { config } from '../config/index';

export const errorHandler: ErrorRequestHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {
  // 1. Handled Application Errors
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(`[AppError ${err.errorCode || 'UNKNOWN'}]: ${err.message}`, {
        url: req.originalUrl,
        method: req.method,
        stack: err.stack,
        details: err.details,
      });
    }

    sendError(res, err.message, err.statusCode, err.errorCode, err.details);
    return;
  }

  // 2. Zod Schema Validation Errors
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
      code: e.code,
    }));

    sendError(res, 'Validation failed for request parameters', 422, 'VALIDATION_ERROR', formattedErrors);
    return;
  }

  // 3. Prisma Database Errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    logger.warn(`[PrismaClientKnownRequestError ${err.code}]: ${err.message}`, {
      code: err.code,
      meta: err.meta,
      url: req.originalUrl,
    });

    switch (err.code) {
      case 'P2002': {
        const fields = (err.meta?.target as string[])?.join(', ') || 'field';
        sendError(
          res,
          `A record with this ${fields} already exists.`,
          409,
          'UNIQUE_CONSTRAINT_VIOLATION',
          { target: err.meta?.target }
        );
        return;
      }
      case 'P2025': {
        sendError(
          res,
          'The requested record was not found in the database.',
          404,
          'RECORD_NOT_FOUND'
        );
        return;
      }
      case 'P2003': {
        sendError(
          res,
          'Database foreign key constraint violation.',
          400,
          'FOREIGN_KEY_VIOLATION'
        );
        return;
      }
      default:
        sendError(
          res,
          'A database operation error occurred.',
          400,
          `DB_ERROR_${err.code}`
        );
        return;
    }
  }

  // 4. JSON Syntax Error in request body
  if (err instanceof SyntaxError && 'status' in err && err.status === 400 && 'body' in err) {
    sendError(res, 'Malformed JSON payload received in request body.', 400, 'INVALID_JSON_BODY');
    return;
  }

  // 5. Unhandled Internal Server Errors
  logger.error(`[UnhandledError]: ${err.message}`, {
    url: req.originalUrl,
    method: req.method,
    stack: err.stack,
  });

  const responseMessage = config.isProduction
    ? 'An unexpected internal server error occurred. Please contact support.'
    : err.message || 'Internal Server Error';

  sendError(
    res,
    responseMessage,
    500,
    'INTERNAL_SERVER_ERROR',
    config.isDevelopment ? { stack: err.stack } : undefined
  );
};

