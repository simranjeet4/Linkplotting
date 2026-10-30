import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index';
import { prisma, isPrismaOnline } from '../config/prisma';
import { sendError } from '../utils/apiResponse';
import { UserRole } from '@prisma/client';
import { dbStore } from '../services/store.service';

export interface JwtUserPayload {
  userId: string;
  email?: string;
  organizationId?: string;
  role?: UserRole;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  isActive: boolean;
  emailVerified: boolean;
}

export interface AuthenticatedOrganization {
  id: string;
  name: string;
  slug: string;
  plan: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  organization?: AuthenticatedOrganization;
  organizationId?: string;
  membership?: {
    organizationId: string;
    role: UserRole;
  };
  token?: string;
}

export type AuthRequest = AuthenticatedRequest;

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 'Authentication required. No Bearer token provided.', 401, 'UNAUTHORIZED');
      return;
    }

    const token = authHeader.substring(7).trim();
    if (!token) {
      sendError(res, 'Invalid authorization token format.', 401, 'INVALID_TOKEN');
      return;
    }

    let decoded: JwtUserPayload;
    try {
      const secret = config.jwt?.secret || config.JWT_SECRET || 'linkplotting-secret-jwt-key-min-32-chars';
      decoded = jwt.verify(token, secret) as JwtUserPayload;
    } catch (err: unknown) {
      const jwtErr = err as Error;
      if (jwtErr.name === 'TokenExpiredError') {
        sendError(res, 'Token has expired. Please refresh your session.', 401, 'TOKEN_EXPIRED');
        return;
      }
      sendError(res, 'Invalid or malformed token.', 401, 'INVALID_TOKEN');
      return;
    }

    // Lookup user in database with fallback if DB is offline
    let user: AuthenticatedUser | null = null;
    if (isPrismaOnline) {
      try {
        user = await prisma.user.findUnique({
          where: { id: decoded.userId },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
            isActive: true,
            emailVerified: true,
          },
        });
      } catch (e) {}
    }

    if (!user) {
      // Multi-tenant store lookup
      const stored = dbStore.findUserById(decoded.userId);
      if (stored) {
        user = {
          id: stored.id,
          email: stored.email,
          firstName: stored.firstName,
          lastName: stored.lastName,
          avatarUrl: null,
          isActive: stored.isActive,
          emailVerified: true,
        };
      } else if (decoded.userId === 'user-admin-demo-id') {
        user = {
          id: 'user-admin-demo-id',
          email: 'admin@linkplotting.demo',
          firstName: 'Admin',
          lastName: 'User',
          avatarUrl: null,
          isActive: true,
          emailVerified: true,
        };
      } else if (decoded.userId === 'user-manager-demo-id') {
        user = {
          id: 'user-manager-demo-id',
          email: 'manager@linkplotting.demo',
          firstName: 'Alex',
          lastName: 'Vance',
          avatarUrl: null,
          isActive: true,
          emailVerified: true,
        };
      }
    }

    if (!user || !user.isActive) {
      sendError(res, 'User account not found or has been deactivated.', 401, 'ACCOUNT_INACTIVE');
      return;
    }

    // Attach user to request
    req.user = user;
    req.token = token;

    // Resolve active organization:
    const requestedOrgId = (req.headers['x-organization-id'] as string) || decoded.organizationId || (req.params as any).orgId;

    if (isPrismaOnline) {
      try {
        let member;
        if (requestedOrgId) {
          member = await prisma.organizationMember.findUnique({
            where: {
              organizationId_userId: {
                organizationId: requestedOrgId,
                userId: user.id,
              },
            },
            include: {
              organization: true,
            },
          });
        } else {
          member = await prisma.organizationMember.findFirst({
            where: { userId: user.id },
            include: {
              organization: true,
            },
            orderBy: { invitedAt: 'asc' },
          });
        }

        if (member && member.organization) {
          req.organization = {
            id: member.organization.id,
            name: member.organization.name,
            slug: member.organization.slug,
            plan: member.organization.plan,
            role: member.role,
          };
          req.organizationId = member.organization.id;
          req.membership = {
            organizationId: member.organization.id,
            role: member.role,
          };
        }
      } catch (e) {}
    }

    if (!req.organization && user) {
      // Check multi-tenant persistent organizations
      const userOrgs = dbStore.findUserOrgs(user.id);
      let targetOrg = userOrgs.find((o) => o.id === requestedOrgId) || userOrgs[0];

      if (!targetOrg && requestedOrgId && requestedOrgId !== 'org-demo-agency-id') {
        targetOrg = dbStore.findOrgById(requestedOrgId);
      }

      if (targetOrg) {
        const memberInfo = dbStore.getMember(targetOrg.id, user.id);
        const role = (memberInfo?.role || 'ADMIN') as UserRole;
        req.organization = {
          id: targetOrg.id,
          name: targetOrg.name,
          slug: targetOrg.slug,
          plan: targetOrg.plan || 'starter',
          role,
        };
        req.organizationId = targetOrg.id;
        req.membership = {
          organizationId: targetOrg.id,
          role,
        };
      } else {
        const demoRole: UserRole = decoded.userId === 'user-manager-demo-id' ? 'SEO_MANAGER' : 'ADMIN';
        req.organization = {
          id: 'org-demo-agency-id',
          name: 'Demo Agency (Softdeviser)',
          slug: 'demo-agency',
          plan: 'agency',
          role: demoRole,
        };
        req.organizationId = 'org-demo-agency-id';
        req.membership = {
          organizationId: 'org-demo-agency-id',
          role: demoRole,
        };
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};
