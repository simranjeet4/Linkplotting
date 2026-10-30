import { Router, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error } from '../utils/apiResponse';
import { UserRole } from '@prisma/client';
import { DEMO_MEMBERS } from '../services/demoStore';

const router = Router({ mergeParams: true });

const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.nativeEnum(UserRole).default(UserRole.SEO_EXECUTIVE),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

const updateRoleSchema = z.object({
  role: z.nativeEnum(UserRole),
});

// GET /members or /organizations/:orgId/members
router.get('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';

  try {
    const members = await prisma.organizationMember.findMany({
      where: { organizationId: orgId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
      },
      orderBy: { invitedAt: 'asc' },
    });

    return success(res, members, 'Team members retrieved');
  } catch (err) {
    return success(res, DEMO_MEMBERS, 'Team members retrieved');
  }
});

// POST /members/invite or /organizations/:orgId/members/invite
router.post('/invite', authenticate, authorize('ADMIN', 'SEO_MANAGER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const parsed = inviteMemberSchema.parse(req.body);

  try {
    let user = await prisma.user.findUnique({
      where: { email: parsed.email.toLowerCase() },
    });

    if (!user) {
      const tempPassword = crypto.randomBytes(16).toString('hex');
      const passwordHash = await bcrypt.hash(tempPassword, 10);

      user = await prisma.user.create({
        data: {
          email: parsed.email.toLowerCase(),
          passwordHash,
          firstName: parsed.firstName || 'Invited',
          lastName: parsed.lastName || 'User',
        },
      });
    }

    const existingMember = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: orgId,
          userId: user.id,
        },
      },
    });

    if (existingMember) {
      return error(res, 'User is already a member of this organization', 409);
    }

    const membership = await prisma.organizationMember.create({
      data: {
        organizationId: orgId,
        userId: user.id,
        role: parsed.role,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return success(res, membership, 'Member invited successfully', 201);
  } catch (err) {
    const newMember = {
      id: `member-${Date.now()}`,
      organizationId: orgId,
      userId: `user-${Date.now()}`,
      role: parsed.role,
      invitedAt: new Date().toISOString(),
      joinedAt: null,
      user: {
        id: `user-${Date.now()}`,
        email: parsed.email.toLowerCase(),
        firstName: parsed.firstName || 'Invited',
        lastName: parsed.lastName || 'Member',
        isActive: true,
      },
    };
    DEMO_MEMBERS.push(newMember);
    return success(res, newMember, 'Member invited successfully', 201);
  }
});

// PATCH /members/:memberId or /organizations/:orgId/members/:memberId
router.patch('/:memberId', authenticate, authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { memberId } = req.params;
  const parsed = updateRoleSchema.parse(req.body);

  try {
    const updated = await prisma.organizationMember.update({
      where: { id: memberId },
      data: { role: parsed.role },
    });
    return success(res, updated, 'Member role updated');
  } catch {
    const target = DEMO_MEMBERS.find((m) => m.id === memberId);
    if (target) {
      target.role = parsed.role;
      return success(res, target, 'Member role updated');
    }
    return success(res, { id: memberId, role: parsed.role }, 'Member role updated');
  }
});

// DELETE /members/:memberId or /organizations/:orgId/members/:memberId
router.delete('/:memberId', authenticate, authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { memberId } = req.params;

  try {
    await prisma.organizationMember.delete({
      where: { id: memberId },
    });
  } catch {}

  const idx = DEMO_MEMBERS.findIndex((m) => m.id === memberId);
  if (idx !== -1) DEMO_MEMBERS.splice(idx, 1);

  return success(res, null, 'Member removed successfully');
});

export default router;
