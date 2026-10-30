import rateLimit from 'express-rate-limit';
import { config } from '../config/index.js';
import { sendError } from '../utils/apiResponse.js';

/**
 * Global rate limiter for standard API endpoints
 */
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs, // 15 minutes
  max: config.rateLimit.maxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    sendError(
      res,
      'Too many requests from this IP address. Please try again after 15 minutes.',
      429,
      'RATE_LIMIT_EXCEEDED'
    );
  },
});

/**
 * Strict rate limiter for authentication routes (login, register, forgot-password)
 */
export const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs, // 15 minutes
  max: config.rateLimit.authMaxRequests, // 10 attempts
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  handler: (req, res) => {
    sendError(
      res,
      'Too many authentication attempts. Your IP has been temporarily throttled. Please try again later.',
      429,
      'AUTH_RATE_LIMIT_EXCEEDED'
    );
  },
});

/**
 * Rate limiter for resource-intensive Discovery & Search API executions
 */
export const discoveryLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: 10, // 10 discovery launches per minute
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    sendError(
      res,
      'Discovery launch frequency limit reached. Please wait before triggering additional automated crawls.',
      429,
      'DISCOVERY_RATE_LIMIT_EXCEEDED'
    );
  },
});

/**
 * Rate limiter for outreach email dispatch endpoints
 */
export const emailLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: 20, // 20 dispatch requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    sendError(
      res,
      'Outreach email dispatch rate limit reached. Please pace your email campaigns to protect sender reputation.',
      429,
      'EMAIL_RATE_LIMIT_EXCEEDED'
    );
  },
});
