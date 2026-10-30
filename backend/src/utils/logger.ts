import winston from 'winston';
import path from 'path';
import fs from 'fs';
import { config } from '../config/index.js';

const logDir = path.resolve(process.cwd(), config.logging.filePath);

// Ensure logs directory exists if running in an environment where file logs can be written
if (!fs.existsSync(logDir)) {
  try {
    fs.mkdirSync(logDir, { recursive: true });
  } catch {
    // If running in read-only or restricted directory, fallback gracefully
  }
}

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

// Format for console output with nice colors and readable timestamps
const consoleFormat = printf(({ level, message, timestamp: time, stack, ...meta }) => {
  const metaStr = Object.keys(meta).length ? `\n${JSON.stringify(meta, null, 2)}` : '';
  const stackStr = stack ? `\n${stack}` : '';
  return `[${time}] ${level}: ${message}${stackStr}${metaStr}`;
});

export const logger = winston.createLogger({
  level: config.logging.level,
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true })
  ),
  transports: [
    // Console transport
    new winston.transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        consoleFormat
      ),
    }),
  ],
  exitOnError: false,
});

// Add file transports only if not in testing environment
if (!config.isTest) {
  try {
    logger.add(
      new winston.transports.File({
        filename: path.join(logDir, 'error.log'),
        level: 'error',
        format: json(),
        maxsize: 10 * 1024 * 1024, // 10MB
        maxFiles: 5,
      })
    );
    logger.add(
      new winston.transports.File({
        filename: path.join(logDir, 'combined.log'),
        format: json(),
        maxsize: 20 * 1024 * 1024, // 20MB
        maxFiles: 5,
      })
    );
  } catch (err) {
    console.warn('[Logger] Could not initialize file logging:', err);
  }
}

// Morgan stream integration
export const morganStream = {
  write: (message: string) => {
    logger.http(message.trim());
  },
};

export default logger;
