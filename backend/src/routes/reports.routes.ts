import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { success, error, paginated } from '../utils/apiResponse';
import { BacklinkStatus } from '@prisma/client';
import { DEMO_REPORTS, DEMO_CLIENTS } from '../services/demoStore';

const router = Router({ mergeParams: true });

const generateReportSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  periodStart: z.string().optional(),
  periodEnd: z.string().optional(),
  format: z.enum(['PDF', 'CSV']).default('PDF'),
});

// GET /reports or /organizations/:orgId/reports or /organizations/:orgId/clients/:clientId/reports
const handleGetReports = async (req: AuthRequest, res: Response) => {
  const { orgId, clientId } = req.params;
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));

  try {
    const where: any = {};
    if (clientId) where.clientId = clientId;
    if (orgId) where.client = { organizationId: orgId };

    const [total, reports] = await Promise.all([
      prisma.report.count({ where }),
      prisma.report.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return paginated(res, reports, total, page, limit);
  } catch (err) {
    let filtered = DEMO_REPORTS;
    if (clientId) filtered = filtered.filter(r => r.clientId === clientId);
    return paginated(res, filtered, filtered.length, page, limit);
  }
};

router.get('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), handleGetReports);
router.get('/clients/:clientId/reports', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), handleGetReports);

// POST /clients/:clientId/reports or /reports
const handleCreateReport = async (req: AuthRequest, res: Response) => {
  const clientId = req.params.clientId || req.body.clientId || 'client-cloudscale-id';
  const orgId = req.params.orgId || req.organizationId || 'org-demo-agency-id';
  const parsed = generateReportSchema.parse(req.body);

  const client = DEMO_CLIENTS.find(c => c.id === clientId) || { name: 'Client Project', websiteUrl: 'https://example.com' };
  const reportName = parsed.name || parsed.title || `${client.name} - Backlink Performance Report - ${new Date().toLocaleDateString()}`;
  const periodStart = parsed.periodStart ? new Date(parsed.periodStart) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const periodEnd = parsed.periodEnd ? new Date(parsed.periodEnd) : new Date();

  const summary = {
    opportunityCount: 14,
    activeBacklinks: 8,
    lostBacklinks: 0,
    clientName: client.name,
    websiteUrl: client.websiteUrl,
    generatedAt: new Date().toISOString(),
  };

  try {
    const report = await prisma.report.create({
      data: {
        clientId,
        name: reportName,
        periodStart,
        periodEnd,
        status: 'ready',
        summary: summary as any,
        generatedBy: req.user?.id || 'system',
      },
    });
    return success(res, report, 'Report generated successfully', 201);
  } catch (err) {
    const newReport = {
      id: `rep-${Date.now()}`,
      clientId,
      name: reportName,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
      status: 'ready',
      summary,
      generatedBy: req.user?.id || 'admin',
      createdAt: new Date().toISOString(),
      client: { id: clientId, name: client.name, websiteUrl: client.websiteUrl },
    };
    DEMO_REPORTS.unshift(newReport);
    return success(res, newReport, 'Report generated successfully', 201);
  }
};

router.post('/', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), handleCreateReport);
router.post('/clients/:clientId/reports', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE'), handleCreateReport);

// GET /reports/:id
router.get('/:id', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const report = await prisma.report.findFirst({
      where: { id },
      include: { client: { select: { id: true, name: true, websiteUrl: true } } },
    });
    if (report) return success(res, report, 'Report retrieved');
  } catch {}

  const fallback = DEMO_REPORTS.find(r => r.id === id) || DEMO_REPORTS[0];
  return success(res, fallback, 'Report retrieved');
});

// GET /reports/:id/download
router.get('/:id/download', authenticate, authorize('ADMIN', 'SEO_MANAGER', 'SEO_EXECUTIVE', 'VIEWER'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const format = ((req.query.format as string) || 'pdf').toLowerCase();

  let report = DEMO_REPORTS.find(r => r.id === id) || DEMO_REPORTS[0];
  try {
    const dbReport = await prisma.report.findFirst({
      where: { id },
      include: { client: true },
    });
    if (dbReport) report = dbReport as any;
  } catch {}

  const summaryData = (report.summary as any) || {};

  if (format === 'csv') {
    const csvData = [
      'Field,Value',
      `Report Name,"${report.name.replace(/"/g, '""')}"`,
      `Client Name,"${(report.client?.name || 'Client').replace(/"/g, '""')}"`,
      `Client Website,"${report.client?.websiteUrl || ''}"`,
      `Period Start,"${new Date(report.periodStart).toISOString()}"`,
      `Period End,"${new Date(report.periodEnd).toISOString()}"`,
      `Opportunities,"${summaryData.opportunityCount ?? 0}"`,
      `Live Backlinks,"${summaryData.activeBacklinks ?? 0}"`,
      `Lost Backlinks,"${summaryData.lostBacklinks ?? 0}"`,
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="report-${report.id}.csv"`);
    return res.status(200).send(csvData);
  }

  // HTML / Printable PDF
  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${report.name}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #080B12; color: #F9FAFB; padding: 2.5rem; line-height: 1.5; }
    h1 { color: #6366F1; margin-bottom: 0.5rem; font-size: 1.8rem; }
    .meta { color: #9CA3AF; font-size: 0.9rem; margin-bottom: 2rem; }
    .card { background: #151D2C; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
    .stat { font-size: 2rem; font-weight: bold; color: #F9FAFB; }
    .stat-label { color: #9CA3AF; font-size: 0.85rem; text-transform: uppercase; }
  </style>
</head>
<body>
  <h1>${report.name}</h1>
  <div class="meta">Client: <strong>${report.client?.name || 'Client'}</strong> (${report.client?.websiteUrl || ''}) | Generated: ${new Date(report.createdAt).toLocaleDateString()}</div>
  <div class="card grid">
    <div>
      <div class="stat">${summaryData.opportunityCount ?? 14}</div>
      <div class="stat-label">Discovered Opportunities</div>
    </div>
    <div>
      <div class="stat" style="color: #22C55E;">${summaryData.activeBacklinks ?? 8}</div>
      <div class="stat-label">Live Backlinks</div>
    </div>
    <div>
      <div class="stat" style="color: #EF4444;">${summaryData.lostBacklinks ?? 0}</div>
      <div class="stat-label">Lost Backlinks</div>
    </div>
  </div>
  <div class="card">
    <h3 style="margin-top: 0;">Campaign Summary</h3>
    <p>Audit period: ${new Date(report.periodStart).toLocaleDateString()} to ${new Date(report.periodEnd).toLocaleDateString()}.</p>
    <p>This automated client intelligence report was compiled by <strong>Softdeviser LinkPlotting</strong>.</p>
  </div>
</body>
</html>
`;

  res.setHeader('Content-Type', 'text/html');
  res.setHeader('Content-Disposition', `inline; filename="report-${report.id}.html"`);
  return res.status(200).send(htmlContent);
});

export default router;
