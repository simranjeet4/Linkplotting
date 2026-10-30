import { PrismaClient, UserRole, CampaignStatus, OpportunityType, OpportunityStatus, OutreachStatus, BacklinkStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('ðŸŒ± Starting Softdeviser LinkPlotting Database Seeding (Demonstration Data)...');

  // Clean existing demonstration data to allow clean re-seeding
  await prisma.emailActivity.deleteMany();
  await prisma.outreachEmail.deleteMany();
  await prisma.outreachCampaign.deleteMany();
  await prisma.backlinkVerification.deleteMany();
  await prisma.acquiredBacklink.deleteMany();
  await prisma.opportunityEvidence.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.backlinkOpportunity.deleteMany();
  await prisma.discoveryJob.deleteMany();
  await prisma.discoveryQuery.deleteMany();
  await prisma.discoveryCampaign.deleteMany();
  await prisma.clientKeyword.deleteMany();
  await prisma.clientTargetUrl.deleteMany();
  await prisma.competitor.deleteMany();
  await prisma.excludedDomain.deleteMany();
  await prisma.report.deleteMany();
  await prisma.client.deleteMany();
  await prisma.integrationCredential.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.organizationMember.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  console.log('ðŸ§¹ Cleaned existing tables.');

  // 1. Create Organization: Demo Agency
  const organization = await prisma.organization.create({
    data: {
      name: 'Demo Agency (Demonstration)',
      slug: 'demo-agency',
      plan: 'agency_pro',
    },
  });
  console.log(`ðŸ¢ Created Organization: ${organization.name} (${organization.id})`);

  // 2. Hash Password for Demo Users (Demo@123456)
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('Demo@123456', salt);

  // 3. Create Admin User
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@linkplotting.demo',
      passwordHash,
      firstName: 'Alex',
      lastName: 'Vance (Admin Demo)',
      emailVerified: true,
      isActive: true,
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    },
  });

  await prisma.organizationMember.create({
    data: {
      organizationId: organization.id,
      userId: adminUser.id,
      role: UserRole.ADMIN,
      joinedAt: new Date(),
    },
  });
  console.log(`ðŸ‘¤ Created Admin: ${adminUser.email} / Demo@123456`);

  // 4. Create SEO Manager User
  const managerUser = await prisma.user.create({
    data: {
      email: 'manager@linkplotting.demo',
      passwordHash,
      firstName: 'Sarah',
      lastName: 'Connor (Manager Demo)',
      emailVerified: true,
      isActive: true,
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    },
  });

  await prisma.organizationMember.create({
    data: {
      organizationId: organization.id,
      userId: managerUser.id,
      role: UserRole.SEO_MANAGER,
      joinedAt: new Date(),
    },
  });
  console.log(`ðŸ‘¤ Created SEO Manager: ${managerUser.email} / Demo@123456`);

  // 5. Create Client 1: CloudScale AI (B2B SaaS)
  const client1 = await prisma.client.create({
    data: {
      organizationId: organization.id,
      name: 'CloudScale AI (Demo SaaS Client)',
      websiteUrl: 'https://cloudscale.ai',
      industry: 'Cloud Infrastructure & AI DevOps',
      country: 'United States',
      targetMarket: 'DevOps Engineers, CTOs, Enterprise IT',
      language: 'en',
      description: 'Autonomous cloud optimization and container scaling platform powered by LLMs.',
      campaignStatus: CampaignStatus.ACTIVE,
      assignedMemberId: managerUser.id,
      aiAnalysisStatus: 'completed',
      aiAnalysis: {
        domainAuthorityEstimate: 52,
        primaryTopicClusters: ['kubernetes optimization', 'cloud cost intelligence', 'devops ai agents'],
        suggestedAngle: 'Technical deep-dives, benchmark reports, and Kubernetes resource management guides.',
      },
    },
  });

  // Keywords for Client 1
  await prisma.clientKeyword.createMany({
    data: [
      { clientId: client1.id, keyword: 'kubernetes autoscaling cost', isPrimary: true },
      { clientId: client1.id, keyword: 'ai devops monitoring platform', isPrimary: true },
      { clientId: client1.id, keyword: 'cloud waste reduction tools', isPrimary: false },
      { clientId: client1.id, keyword: 'finops automation engine', isPrimary: false },
    ],
  });

  // Target URLs for Client 1
  await prisma.clientTargetUrl.createMany({
    data: [
      { clientId: client1.id, url: 'https://cloudscale.ai/blog/kubernetes-cost-optimization-guide', label: 'Ultimate K8s Guide' },
      { clientId: client1.id, url: 'https://cloudscale.ai/features/autonomous-autoscaling', label: 'Features: Autoscaling' },
    ],
  });

  // Competitors for Client 1
  await prisma.competitor.createMany({
    data: [
      { clientId: client1.id, domain: 'cast.ai', notes: 'Major direct competitor in automated K8s cost optimization.' },
      { clientId: client1.id, domain: 'kubecost.com', notes: 'Leading open source Kubernetes monitoring.' },
    ],
  });

  // 6. Create Client 2: FitPulse Gear (DTC Fitness Brand)
  const client2 = await prisma.client.create({
    data: {
      organizationId: organization.id,
      name: 'FitPulse Gear (Demo E-Commerce Client)',
      websiteUrl: 'https://fitpulsegear.com',
      industry: 'Health, Wellness & Smart Fitness',
      country: 'United States',
      targetMarket: 'Endurance athletes, biohackers, and fitness enthusiasts',
      language: 'en',
      description: 'Connected biometric recovery wearables and smart compression therapy gear.',
      campaignStatus: CampaignStatus.ACTIVE,
      assignedMemberId: adminUser.id,
      aiAnalysisStatus: 'completed',
      aiAnalysis: {
        domainAuthorityEstimate: 41,
        primaryTopicClusters: ['athletic recovery protocols', 'smart compression sleeves', 'vo2 max biohacking'],
        suggestedAngle: 'Product review roundups, exercise physiology studies, recovery gear comparisons.',
      },
    },
  });

  // Keywords for Client 2
  await prisma.clientKeyword.createMany({
    data: [
      { clientId: client2.id, keyword: 'best muscle recovery tools for marathon runners', isPrimary: true },
      { clientId: client2.id, keyword: 'smart compression boots reviews', isPrimary: true },
      { clientId: client2.id, keyword: 'biohacking athletic recovery guide', isPrimary: false },
    ],
  });

  // Target URLs for Client 2
  await prisma.clientTargetUrl.createMany({
    data: [
      { clientId: client2.id, url: 'https://fitpulsegear.com/products/pro-compression-recovery-boots', label: 'Pro Compression Boots Product' },
      { clientId: client2.id, url: 'https://fitpulsegear.com/research/compression-therapy-delayed-onset-muscle-soreness', label: 'DOMS Research Study' },
    ],
  });

  // Competitors for Client 2
  await prisma.competitor.createMany({
    data: [
      { clientId: client2.id, domain: 'therabody.com', notes: 'Market leader in pneumatic compression.' },
      { clientId: client2.id, domain: 'hyperice.com', notes: 'Major competitor in athlete recovery gear.' },
    ],
  });

  console.log(`ðŸ“¦ Created 2 Clients: ${client1.name} & ${client2.name}`);

  // 7. Create Discovery Campaign for Client 1
  const discoveryCampaign1 = await prisma.discoveryCampaign.create({
    data: {
      clientId: client1.id,
      name: 'Q3 DevOps & Cloud Architecture Discovery',
      status: 'COMPLETED',
      totalQueries: 12,
      totalResults: 140,
      newOpportunities: 8,
      startedAt: new Date(Date.now() - 3600 * 1000 * 24),
      completedAt: new Date(Date.now() - 3600 * 1000 * 22),
      config: {
        searchEngines: ['brave', 'google'],
        minConfidenceScore: 70,
        categories: ['GUEST_POST', 'RESOURCE_PAGE', 'EDITORIAL'],
      },
    },
  });

  // Sample Query
  const query1 = await prisma.discoveryQuery.create({
    data: {
      campaignId: discoveryCampaign1.id,
      queryText: 'inurl:resources "kubernetes cost" OR "cloud cost management"',
      category: OpportunityType.RESOURCE_PAGE,
      keyword: 'kubernetes autoscaling cost',
      resultsCount: 24,
      status: 'completed',
      executedAt: new Date(),
    },
  });

  // 8. Sample Backlink Opportunities for Client 1
  const opp1 = await prisma.backlinkOpportunity.create({
    data: {
      clientId: client1.id,
      queryId: query1.id,
      websiteUrl: 'https://devopsdigest.com/resources-cloud-cost-management-2026',
      domain: 'devopsdigest.com',
      pageTitle: 'Comprehensive Cloud Cost Management Resources & Tool Index 2026',
      metaDescription: 'A curated directory of leading cloud optimization utilities, autoscalers, and FinOps frameworks for enterprise engineering teams.',
      opportunityType: OpportunityType.RESOURCE_PAGE,
      relevantKeyword: 'kubernetes autoscaling cost',
      sourceQuery: query1.queryText,
      confidenceScore: 94,
      priority: 'high',
      status: OpportunityStatus.APPROVED,
      domainRating: 78.0,
      domainAuthority: 74.0,
      organicTraffic: 145000,
      referringDomains: 4200,
      spamScore: 1.2,
      metricsProvider: 'dataforseo',
      contactDiscovered: true,
      proposedTargetUrl: 'https://cloudscale.ai/blog/kubernetes-cost-optimization-guide',
      aiScoreBreakdown: {
        relevance: 98,
        domainAuthority: 85,
        outreachFeasibility: 92,
        contextMatch: 96,
      },
      aiExplanation: 'Highly authoritative DevOps resource hub with active outgoing dofollow links in the cloud cost category. Adding the CloudScale AI guide adds direct editorial value.',
    },
  });

  // Contact for Opportunity 1
  await prisma.contact.create({
    data: {
      opportunityId: opp1.id,
      clientId: client1.id,
      name: 'Marcus Brody',
      position: 'Senior Content Director',
      email: 'm.brody@devopsdigest.com',
      website: 'https://devopsdigest.com',
      confidenceLevel: 'high',
      verified: true,
    },
  });

  const opp2 = await prisma.backlinkOpportunity.create({
    data: {
      clientId: client1.id,
      queryId: query1.id,
      websiteUrl: 'https://thenewstack.io/write-for-us',
      domain: 'thenewstack.io',
      pageTitle: 'Contribute Engineering Architecture Articles - The New Stack',
      metaDescription: 'Guidelines for contributing in-depth Kubernetes, container orchestration, and serverless articles to The New Stack.',
      opportunityType: OpportunityType.GUEST_POST,
      relevantKeyword: 'ai devops monitoring platform',
      sourceQuery: 'inurl:write-for-us "kubernetes"',
      confidenceScore: 89,
      priority: 'high',
      status: OpportunityStatus.IN_OUTREACH,
      domainRating: 88.0,
      domainAuthority: 86.0,
      organicTraffic: 820000,
      referringDomains: 16500,
      spamScore: 0.8,
      metricsProvider: 'dataforseo',
      contactDiscovered: true,
      proposedTargetUrl: 'https://cloudscale.ai',
      aiScoreBreakdown: {
        relevance: 94,
        domainAuthority: 95,
        outreachFeasibility: 80,
      },
      aiExplanation: 'Tier-1 technology publication actively seeking thought leadership pieces on automated cloud cost governance.',
    },
  });

  // Contact for Opportunity 2
  await prisma.contact.create({
    data: {
      opportunityId: opp2.id,
      clientId: client1.id,
      name: 'Heather Joslyn',
      position: 'Features Editor',
      email: 'hjoslyn@thenewstack.io',
      confidenceLevel: 'medium',
      verified: true,
    },
  });

  const opp3 = await prisma.backlinkOpportunity.create({
    data: {
      clientId: client1.id,
      websiteUrl: 'https://hackernoon.com/stories/cloud-infrastructure-trends',
      domain: 'hackernoon.com',
      pageTitle: 'The State of Kubernetes Cost Management',
      metaDescription: 'How engineering organizations cut cloud bills by 40% with intelligent scaling agents.',
      opportunityType: OpportunityType.EDITORIAL,
      confidenceScore: 82,
      priority: 'medium',
      status: OpportunityStatus.BACKLINK_ACQUIRED,
      domainRating: 84.0,
      domainAuthority: 81.0,
      organicTraffic: 1200000,
      referringDomains: 28000,
      metricsProvider: 'dataforseo',
      contactDiscovered: true,
    },
  });

  // 9. Create Acquired Backlink for Opportunity 3
  const acquiredLink1 = await prisma.acquiredBacklink.create({
    data: {
      clientId: client1.id,
      opportunityId: opp3.id,
      sourceUrl: 'https://hackernoon.com/stories/cloud-infrastructure-trends',
      sourceDomain: 'hackernoon.com',
      targetUrl: 'https://cloudscale.ai/features/autonomous-autoscaling',
      anchorText: 'autonomous autoscaling engine',
      isFollow: true,
      isSponsored: false,
      isUgc: false,
      status: BacklinkStatus.LIVE,
      firstVerifiedAt: new Date(Date.now() - 3600 * 1000 * 48),
      lastCheckedAt: new Date(),
      lastLiveAt: new Date(),
      notes: 'Successfully placed in editorial technology roundup article. Dofollow index verified.',
    },
  });

  await prisma.backlinkVerification.create({
    data: {
      backlinkId: acquiredLink1.id,
      status: BacklinkStatus.LIVE,
      httpStatus: 200,
      linkFound: true,
      anchorText: 'autonomous autoscaling engine',
      isFollow: true,
      pageAccessible: true,
      checkedAt: new Date(),
    },
  });

  // 10. Create Outreach Campaign & Sample Outreach Emails
  const outreachCampaign = await prisma.outreachCampaign.create({
    data: {
      clientId: client1.id,
      name: 'Q3 Tier-1 Engineering Thought Leadership Outreach',
      status: OutreachStatus.SENT,
      fromName: 'Sarah Connor',
      fromEmail: 'manager@linkplotting.demo',
      replyToEmail: 'manager@linkplotting.demo',
      assignedToId: managerUser.id,
      totalEmails: 15,
      sentCount: 12,
      repliedCount: 3,
      interestedCount: 2,
    },
  });

  await prisma.outreachEmail.create({
    data: {
      campaignId: outreachCampaign.id,
      opportunityId: opp2.id,
      clientId: client1.id,
      subject: 'Pitch: 3 Lessons from Slashing 45% of EKS Cluster Spend at Scale',
      bodyHtml: `<p>Hi Heather,</p><p>Loved your recent piece on modern FinOps pipelines. Our engineering lead recently conducted a benchmark analysis of 120 Kubernetes clusters identifying the 3 most common CPU over-allocation culprits.</p><p>We would love to draft an exclusive technical breakdown for The New Stack's readers with raw data charts and architectural recommendations.</p><p>Would you be open to reviewing the outline?</p><p>Best regards,<br/>Sarah Connor</p>`,
      bodyText: 'Hi Heather, Loved your recent piece on modern FinOps pipelines...',
      toEmail: 'hjoslyn@thenewstack.io',
      toName: 'Heather Joslyn',
      fromEmail: 'manager@linkplotting.demo',
      fromName: 'Sarah Connor',
      status: OutreachStatus.REPLIED,
      sentAt: new Date(Date.now() - 3600 * 1000 * 36),
      openedAt: new Date(Date.now() - 3600 * 1000 * 34),
      repliedAt: new Date(Date.now() - 3600 * 1000 * 12),
      activities: {
        create: [
          { activityType: 'sent', occurredAt: new Date(Date.now() - 3600 * 1000 * 36) },
          { activityType: 'opened', occurredAt: new Date(Date.now() - 3600 * 1000 * 34) },
          { activityType: 'replied', occurredAt: new Date(Date.now() - 3600 * 1000 * 12) },
        ],
      },
    },
  });

  console.log('âœ… Demonstration Data Seeding completed successfully!');
  console.log(`
=====================================================
  Softdeviser LinkPlotting Demo Credentials
=====================================================
  Admin Portal:    admin@linkplotting.demo / Demo@123456
  Manager Portal:  manager@linkplotting.demo / Demo@123456
  Organization:    Demo Agency (slug: demo-agency)
=====================================================
  `);
}

main()
  .catch((e) => {
    console.error('âŒ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

