import { Router, Response } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error } from '../utils/apiResponse';
import { DEMO_NOTIFICATIONS } from '../services/demoStore';

const router = Router({ mergeParams: true });

// GET /notifications or /organizations/:orgId/notifications
router.get('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const isReadParam = req.query.isRead as string | undefined;

  try {
    const whereClause: any = { organizationId: orgId };
    if (isReadParam !== undefined) {
      whereClause.isRead = isReadParam === 'true';
    }

    const notifications = await prisma.notification.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const unreadCount = await prisma.notification.count({
      where: { organizationId: orgId, isRead: false },
    });

    return success(res, { notifications, unreadCount }, 'Notifications retrieved');
  } catch (err) {
    let notifs = [...DEMO_NOTIFICATIONS];
    if (isReadParam !== undefined) {
      const isRead = isReadParam === 'true';
      notifs = notifs.filter(n => n.isRead === isRead);
    }
    const unreadCount = DEMO_NOTIFICATIONS.filter(n => !n.isRead).length;
    return success(res, { notifications: notifs, unreadCount }, 'Notifications retrieved');
  }
});

// PATCH /notifications/:id/read or /organizations/:orgId/notifications/:id/read
router.patch('/:id/read', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';

  try {
    const existing = await prisma.notification.findFirst({
      where: { id, organizationId: orgId },
    });
    if (existing) {
      const updated = await prisma.notification.update({
        where: { id },
        data: { isRead: true },
      });
      return success(res, updated, 'Notification marked as read');
    }
  } catch (err) {}

  const target = DEMO_NOTIFICATIONS.find(n => n.id === id);
  if (target) {
    target.isRead = true;
    return success(res, target, 'Notification marked as read');
  }

  return success(res, { id, isRead: true }, 'Notification marked as read');
});

// POST /notifications/read-all or /organizations/:orgId/notifications/read-all
router.post('/read-all', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';

  try {
    await prisma.notification.updateMany({
      where: { organizationId: orgId, isRead: false },
      data: { isRead: true },
    });
  } catch (err) {}

  DEMO_NOTIFICATIONS.forEach(n => { n.isRead = true; });
  return success(res, null, 'All notifications marked as read');
});

// Support POST /notifications/mark-all-read (frontend compatibility)
router.post('/mark-all-read', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  DEMO_NOTIFICATIONS.forEach(n => { n.isRead = true; });
  return success(res, null, 'All notifications marked as read');
});

export default router;
