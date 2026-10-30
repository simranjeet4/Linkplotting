import { Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { AuthenticatedRequest } from './auth';
import { sendError } from '../utils/apiResponse';

export { UserRole };

// Define numeric hierarchy for permission checks
const roleHierarchy: Record<UserRole, number> = {
  ADMIN: 4,
  SEO_MANAGER: 3,
  SEO_EXECUTIVE: 2,
  VIEWER: 1,
};

/**
 * Middleware factory to authorize users based on their active role in the organization.
 * Supports both authorize('ADMIN', 'SEO_MANAGER') and authorize(['ADMIN', 'SEO_MANAGER']).
 */
export const authorize = (
  ...roles: (UserRole | string | (UserRole | string)[])[]
) => {
  const allowedRoles = (roles.flat() as string[]).map((r) => String(r)) as UserRole[];

  return (req: any, res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;

    if (!authReq.user) {
      sendError(res, 'Authentication required before authorization.', 401, 'UNAUTHORIZED');
      return;
    }

    const currentRole = authReq.organization?.role || (authReq.membership?.role as UserRole);

    if (!currentRole) {
      sendError(res, 'Active organization context required for this action.', 403, 'NO_ORGANIZATION_CONTEXT');
      return;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(currentRole)) {
      sendError(
        res,
        `Permission denied. Required role: ${allowedRoles.join(' or ')}. Your role: ${currentRole}`,
        403,
        'FORBIDDEN'
      );
      return;
    }

    next();
  };
};

/**
 * Convenience helper for ADMIN only routes
 */
export const requireAdmin = authorize('ADMIN');

/**
 * Convenience helper for Manager or Admin routes
 */
export const requireManagerOrAdmin = authorize('ADMIN', 'SEO_MANAGER');

/**
 * Convenience helper for Executive, Manager or Admin routes
 */
export const requireExecutiveOrAbove = authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE');
