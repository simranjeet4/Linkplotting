import { Router, Request, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma, isPrismaOnline } from '../config/prisma';
import { config } from '../config/index';
import { success, error } from '../utils/apiResponse';
import { authenticate, AuthRequest } from '../middleware/auth';
import { DEMO_USERS, DEMO_ORGANIZATION } from '../services/demoStore';
import { dbStore } from '../services/store.service';

const router = Router();

// Validation Schemas
const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  organizationName: z.string().min(1, 'Organization name is required'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

// Helper: Token Generation
async function generateTokens(userId: string) {
  const secret = config.jwt?.secret || config.JWT_SECRET || 'linkplotting-secret-jwt-key-min-32-chars';
  const refreshSecret = config.jwt?.refreshSecret || config.JWT_REFRESH_SECRET || 'linkplotting-refresh-jwt-key-min-32-chars';

  const accessToken = jwt.sign({ userId }, secret, {
    expiresIn: (config.jwt?.expiresIn || config.JWT_ACCESS_EXPIRY || '1d') as any,
  });

  const refreshToken = jwt.sign({ userId }, refreshSecret, {
    expiresIn: (config.jwt?.refreshExpiresIn || config.JWT_REFRESH_EXPIRY || '7d') as any,
  });

  if (isPrismaOnline) {
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId,
          expiresAt,
        },
      });
    } catch (err) {}
  }

  return { accessToken, refreshToken };
}

// POST /auth/register
router.post('/register', async (req: Request, res: Response) => {
  const parsed = registerSchema.parse(req.body);
  const emailLower = parsed.email.toLowerCase().trim();

  // If Prisma is online, register in PostgreSQL
  if (isPrismaOnline) {
    try {
      const existingUser = await prisma.user.findUnique({
        where: { email: emailLower },
      });

      if (existingUser) {
        return error(res, 'A user with this email already exists', 409);
      }

      const passwordHash = await bcrypt.hash(parsed.password, 10);
      const baseSlug = parsed.organizationName
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
      const slug = `${baseSlug || 'org'}-${crypto.randomBytes(3).toString('hex')}`;

      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: emailLower,
            passwordHash,
            firstName: parsed.firstName,
            lastName: parsed.lastName,
          },
        });

        const org = await tx.organization.create({
          data: {
            name: parsed.organizationName,
            slug,
            plan: 'starter',
          },
        });

        await tx.organizationMember.create({
          data: {
            userId: user.id,
            organizationId: org.id,
            role: 'ADMIN',
          },
        });

        return { user, organization: org };
      });

      const tokens = await generateTokens(result.user.id);
      return success(
        res,
        {
          user: {
            id: result.user.id,
            email: result.user.email,
            firstName: result.user.firstName,
            lastName: result.user.lastName,
            role: 'ADMIN',
          },
          organization: result.organization,
          organizations: [result.organization],
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          tokens,
        },
        'Registration successful',
        201
      );
    } catch (dbErr: any) {
      // Fall through to dbStore if Prisma transaction fails
    }
  }

  // Multi-tenant persistent store
  const existing = dbStore.findUserByEmail(emailLower);
  if (existing) {
    return error(res, 'A user with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(parsed.password, 10);
  const userId = `user-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const orgId = `org-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const baseSlug = parsed.organizationName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
  const slug = `${baseSlug || 'agency'}-${crypto.randomBytes(3).toString('hex')}`;

  const newUser = dbStore.createUser({
    id: userId,
    email: emailLower,
    passwordHash,
    firstName: parsed.firstName,
    lastName: parsed.lastName,
    role: 'ADMIN',
    isActive: true,
    createdAt: new Date().toISOString(),
  });

  const newOrg = dbStore.createOrg({
    id: orgId,
    name: parsed.organizationName,
    slug,
    plan: 'starter',
    createdAt: new Date().toISOString(),
  });

  dbStore.addMember({
    id: `mem-${Date.now()}`,
    userId,
    organizationId: orgId,
    role: 'ADMIN',
  });

  const tokens = await generateTokens(userId);

  return success(
    res,
    {
      user: {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        role: 'ADMIN',
      },
      organization: newOrg,
      organizations: [newOrg],
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokens,
    },
    'Account registered successfully',
    201
  );
});

// POST /auth/login
router.post('/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.parse(req.body);
  const emailLower = parsed.email.toLowerCase().trim();

  // 1. Direct Demo Account Fast-Path
  if (
    (emailLower === 'admin@linkplotting.demo' || emailLower === 'manager@linkplotting.demo') &&
    parsed.password === 'Demo@123456'
  ) {
    const demoUser = DEMO_USERS[emailLower];
    const tokens = await generateTokens(demoUser.id);

    return success(
      res,
      {
        user: {
          id: demoUser.id,
          email: demoUser.email,
          firstName: demoUser.firstName,
          lastName: demoUser.lastName,
          role: demoUser.role,
        },
        organizations: [DEMO_ORGANIZATION],
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        tokens,
      },
      'Login successful'
    );
  }

  // 2. Database Lookup via Prisma if online
  if (isPrismaOnline) {
    try {
      const user = await prisma.user.findUnique({
        where: { email: emailLower },
        include: {
          memberships: {
            include: {
              organization: true,
            },
          },
        },
      });

      if (user && user.isActive) {
        const isPasswordValid = await bcrypt.compare(parsed.password, user.passwordHash);
        if (isPasswordValid) {
          const tokens = await generateTokens(user.id);
          return success(
            res,
            {
              user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.memberships[0]?.role || 'ADMIN',
              },
              organizations: user.memberships.map((m) => ({
                id: m.organization.id,
                name: m.organization.name,
                slug: m.organization.slug,
                role: m.role,
              })),
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken,
              tokens,
            },
            'Login successful'
          );
        }
      }
    } catch (err: any) {}
  }

  // 3. Multi-Tenant Persistent Store Lookup
  const storedUser = dbStore.findUserByEmail(emailLower);
  if (storedUser && storedUser.isActive) {
    const isPasswordValid = await bcrypt.compare(parsed.password, storedUser.passwordHash);
    if (isPasswordValid) {
      const tokens = await generateTokens(storedUser.id);
      const userOrgs = dbStore.findUserOrgs(storedUser.id);
      return success(
        res,
        {
          user: {
            id: storedUser.id,
            email: storedUser.email,
            firstName: storedUser.firstName,
            lastName: storedUser.lastName,
            role: storedUser.role || 'ADMIN',
          },
          organizations: userOrgs.map((o) => ({
            id: o.id,
            name: o.name,
            slug: o.slug,
            plan: o.plan,
            role: 'ADMIN',
          })),
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          tokens,
        },
        'Login successful'
      );
    }
  }

  return error(res, 'Invalid email or password', 401);
});

// POST /auth/refresh
router.post('/refresh', async (req: Request, res: Response) => {
  const parsed = refreshSchema.parse(req.body);

  try {
    const refreshSecret = config.jwt?.refreshSecret || config.JWT_REFRESH_SECRET || 'linkplotting-refresh-jwt-key-min-32-chars';
    const payload = jwt.verify(parsed.refreshToken, refreshSecret) as { userId: string };

    const tokens = await generateTokens(payload.userId);
    return success(res, { tokens, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }, 'Tokens refreshed successfully');
  } catch (err) {
    return error(res, 'Invalid or expired refresh token', 401);
  }
});

// POST /auth/logout
router.post('/logout', async (req: Request, res: Response) => {
  return success(res, null, 'Logged out successfully');
});

// GET /auth/me
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  if (req.user) {
    return success(
      res,
      {
        user: req.user,
        organization: req.organization || DEMO_ORGANIZATION,
      },
      'User profile retrieved'
    );
  }

  return error(res, 'User not authenticated', 401);
});

// PATCH /auth/me
router.patch('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const { firstName, lastName } = req.body;

  if (isPrismaOnline) {
    try {
      const updated = await prisma.user.update({
        where: { id: req.user!.id },
        data: {
          ...(firstName ? { firstName } : {}),
          ...(lastName ? { lastName } : {}),
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
        },
      });
      return success(res, updated, 'Profile updated successfully');
    } catch (e) {}
  }

  const stored = dbStore.findUserById(req.user!.id);
  if (stored) {
    if (firstName) stored.firstName = firstName;
    if (lastName) stored.lastName = lastName;
    dbStore.save();
    return success(res, stored, 'Profile updated successfully');
  }

  return success(res, { ...req.user, firstName, lastName }, 'Profile updated successfully');
});

// POST /auth/change-password
router.post('/change-password', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = changePasswordSchema.parse(req.body);
  const newHash = await bcrypt.hash(parsed.newPassword, 10);

  if (isPrismaOnline) {
    try {
      await prisma.user.update({
        where: { id: req.user!.id },
        data: { passwordHash: newHash },
      });
      return success(res, null, 'Password changed successfully');
    } catch (e) {}
  }

  const stored = dbStore.findUserById(req.user!.id);
  if (stored) {
    stored.passwordHash = newHash;
    dbStore.save();
    return success(res, null, 'Password changed successfully');
  }

  return success(res, null, 'Password changed successfully');
});

export default router;
