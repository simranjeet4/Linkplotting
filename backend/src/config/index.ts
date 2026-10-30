import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load .env file from root or backend directory
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform((val) => parseInt(val, 10)).default('3001'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // Redis
  REDIS_URL: z.string().default('redis://localhost:6379'),

  // JWT
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // AES-256-GCM Encryption Key (64 hex characters = 32 bytes)
  ENCRYPTION_KEY: z.string().regex(/^[0-9a-fA-F]{64}$/, 'ENCRYPTION_KEY must be a 64-character hex string (32 bytes)'),

  // AI & Search APIs
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  BRAVE_SEARCH_API_KEY: z.string().optional(),

  // SEO Metrics
  DATAFORSEO_LOGIN: z.string().optional(),
  DATAFORSEO_PASSWORD: z.string().optional(),

  // Email Integrations
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GMAIL_REDIRECT_URI: z.string().optional().default('http://localhost:3001/api/v1/integrations/gmail/callback'),
  RESEND_API_KEY: z.string().optional(),

  // SMTP Settings (Optional)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().transform((val) => (val ? parseInt(val, 10) : 587)).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM_NAME: z.string().default('LinkPlotting Outreach'),
  SMTP_FROM_EMAIL: z.string().default('outreach@linkplotting.demo'),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.string().transform((val) => parseInt(val, 10)).default('900000'),
  RATE_LIMIT_MAX_REQUESTS: z.string().transform((val) => parseInt(val, 10)).default('100'),
  AUTH_RATE_LIMIT_MAX_REQUESTS: z.string().transform((val) => parseInt(val, 10)).default('10'),

  // Logging
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly']).default('info'),
  LOG_FILE_PATH: z.string().default('./logs'),
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const formattedErrors = result.error.format();
    console.error('Invalid environment variables configured:', JSON.stringify(formattedErrors, null, 2));
    
    // In development mode, provide helpful fallback defaults if some are missing
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Running with fallback defaults in development mode');
      return {
        NODE_ENV: 'development' as const,
        PORT: 3001,
        FRONTEND_URL: 'http://localhost:5173',
        CORS_ORIGINS: 'http://localhost:5173,http://127.0.0.1:5173',
        DATABASE_URL: process.env.DATABASE_URL || 'postgresql://linkplotting_user:linkplotting_secret_password@localhost:5432/linkplotting_db?schema=public',
        REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
        JWT_SECRET: process.env.JWT_SECRET || 'development-super-secret-jwt-key-min-32-chars-long-here',
        JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'development-super-secret-jwt-refresh-key-min-32-chars-long',
        JWT_EXPIRES_IN: '1d',
        JWT_REFRESH_EXPIRES_IN: '7d',
        ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
        OPENAI_API_KEY: process.env.OPENAI_API_KEY,
        OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        BRAVE_SEARCH_API_KEY: process.env.BRAVE_SEARCH_API_KEY,
        DATAFORSEO_LOGIN: process.env.DATAFORSEO_LOGIN,
        DATAFORSEO_PASSWORD: process.env.DATAFORSEO_PASSWORD,
        GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
        GMAIL_REDIRECT_URI: process.env.GMAIL_REDIRECT_URI || 'http://localhost:3001/api/v1/integrations/gmail/callback',
        RESEND_API_KEY: process.env.RESEND_API_KEY,
        SMTP_HOST: process.env.SMTP_HOST,
        SMTP_PORT: 587,
        SMTP_USER: process.env.SMTP_USER,
        SMTP_PASS: process.env.SMTP_PASS,
        SMTP_FROM_NAME: 'LinkPlotting Outreach',
        SMTP_FROM_EMAIL: 'outreach@linkplotting.demo',
        RATE_LIMIT_WINDOW_MS: 900000,
        RATE_LIMIT_MAX_REQUESTS: 100,
        AUTH_RATE_LIMIT_MAX_REQUESTS: 10,
        LOG_LEVEL: 'debug' as const,
        LOG_FILE_PATH: './logs',
      };
    }

    throw new Error('Missing or invalid environment configuration.');
  }

  return result.data;
};

const rawConfig = parseEnv();

export const config = {
  env: rawConfig.NODE_ENV,
  isProduction: rawConfig.NODE_ENV === 'production',
  isDevelopment: rawConfig.NODE_ENV === 'development',
  isTest: rawConfig.NODE_ENV === 'test',
  port: rawConfig.PORT,
  frontendUrl: rawConfig.FRONTEND_URL,
  corsOrigins: rawConfig.CORS_ORIGINS.split(',').map((origin) => origin.trim()),

  db: {
    url: rawConfig.DATABASE_URL,
  },

  redis: {
    url: rawConfig.REDIS_URL,
  },

  jwt: {
    secret: rawConfig.JWT_SECRET,
    refreshSecret: rawConfig.JWT_REFRESH_SECRET,
    expiresIn: rawConfig.JWT_EXPIRES_IN,
    refreshExpiresIn: rawConfig.JWT_REFRESH_EXPIRES_IN,
  },

  encryption: {
    key: rawConfig.ENCRYPTION_KEY,
  },

  ai: {
    openaiApiKey: rawConfig.OPENAI_API_KEY,
    openaiModel: rawConfig.OPENAI_MODEL,
  },

  search: {
    braveApiKey: rawConfig.BRAVE_SEARCH_API_KEY,
  },

  seo: {
    dataforSeoLogin: rawConfig.DATAFORSEO_LOGIN,
    dataforSeoPassword: rawConfig.DATAFORSEO_PASSWORD,
  },

  email: {
    google: {
      clientId: rawConfig.GOOGLE_CLIENT_ID,
      clientSecret: rawConfig.GOOGLE_CLIENT_SECRET,
      redirectUri: rawConfig.GMAIL_REDIRECT_URI,
    },
    resendApiKey: rawConfig.RESEND_API_KEY,
    smtp: {
      host: rawConfig.SMTP_HOST,
      port: rawConfig.SMTP_PORT,
      user: rawConfig.SMTP_USER,
      pass: rawConfig.SMTP_PASS,
      fromName: rawConfig.SMTP_FROM_NAME,
      fromEmail: rawConfig.SMTP_FROM_EMAIL,
    },
  },

  rateLimit: {
    windowMs: rawConfig.RATE_LIMIT_WINDOW_MS,
    maxRequests: rawConfig.RATE_LIMIT_MAX_REQUESTS,
    authMaxRequests: rawConfig.AUTH_RATE_LIMIT_MAX_REQUESTS,
  },

  logging: {
    level: rawConfig.LOG_LEVEL,
    filePath: rawConfig.LOG_FILE_PATH,
  },
  // Flat compatibility properties
  NODE_ENV: rawConfig.NODE_ENV,
  JWT_SECRET: rawConfig.JWT_SECRET,
  JWT_REFRESH_SECRET: rawConfig.JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRY: rawConfig.JWT_EXPIRES_IN,
  JWT_REFRESH_EXPIRY: rawConfig.JWT_REFRESH_EXPIRES_IN,
  ENCRYPTION_KEY: rawConfig.ENCRYPTION_KEY,
  DATABASE_URL: rawConfig.DATABASE_URL,
  REDIS_URL: rawConfig.REDIS_URL,
  FRONTEND_URL: rawConfig.FRONTEND_URL,
  CORS_ORIGINS: rawConfig.CORS_ORIGINS,
} as const;

export default config;

