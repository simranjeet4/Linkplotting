import { prisma } from '../../config/prisma';
import { safeFetchHtml } from '../../utils/httpFetcher';
import { logger } from '../../utils/logger';

export interface DiscoveredContact {
  email: string;
  name?: string;
  role?: string;
  source: string;
  confidence: number;
}

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

const JUNK_EMAIL_PATTERNS = [
  /sentry/i,
  /wixpress/i,
  /cloudflare/i,
  /example\.com/i,
  /yourdomain\.com/i,
  /\.(png|jpg|jpeg|gif|webp|svg)$/i,
];

export async function discoverContactsForOpportunity(
  opportunityId: string,
  organizationId: string
): Promise<DiscoveredContact[]> {
  const opportunity = await prisma.backlinkOpportunity.findFirst({
    where: { id: opportunityId, client: { organizationId } },
  });

  if (!opportunity) {
    throw new Error('Opportunity not found');
  }

  const discoveredMap = new Map<string, DiscoveredContact>();
  const pagesToScan = [
    opportunity.websiteUrl,
    `https://${opportunity.domain}/contact`,
    `https://${opportunity.domain}/contact-us`,
    `https://${opportunity.domain}/about`,
    `https://${opportunity.domain}/about-us`,
    `https://${opportunity.domain}/team`,
    `https://${opportunity.domain}/write-for-us`,
  ];

  for (const pageUrl of pagesToScan) {
    try {
      const response = await safeFetchHtml(pageUrl);
      const matches = response.html.match(EMAIL_REGEX) || [];

      for (const rawEmail of matches) {
        const email = rawEmail.toLowerCase().trim();
        if (JUNK_EMAIL_PATTERNS.some((p) => p.test(email))) continue;

        if (!discoveredMap.has(email)) {
          let role = 'Editorial / General Contact';
          let confidence = 0.7;

          if (email.startsWith('editor') || email.includes('editor')) {
            role = 'Editor';
            confidence = 0.95;
          } else if (email.startsWith('content') || email.includes('content')) {
            role = 'Content Manager';
            confidence = 0.9;
          } else if (email.startsWith('press') || email.startsWith('media')) {
            role = 'PR & Media';
            confidence = 0.85;
          } else if (email.startsWith('guest') || email.startsWith('outreach')) {
            role = 'Outreach Coordinator';
            confidence = 0.9;
          } else if (email.startsWith('info') || email.startsWith('contact') || email.startsWith('hello')) {
            role = 'General Inquiries';
            confidence = 0.65;
          }

          // Extract potential name from email prefix (e.g. john.doe@)
          let inferredName: string | undefined;
          const prefix = email.split('@')[0];
          if (prefix.includes('.')) {
            inferredName = prefix
              .split('.')
              .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
              .join(' ');
          }

          discoveredMap.set(email, {
            email,
            name: inferredName,
            role,
            source: pageUrl,
            confidence,
          });
        }
      }

      // If we already have 3 good contacts, we can stop scanning
      if (discoveredMap.size >= 3) break;
    } catch (err: any) {
      // It's normal for subpages (e.g. /write-for-us) to return 404
      logger.debug(`Could not scan ${pageUrl} for contacts: ${err.message}`);
    }
  }

  const contactsList = Array.from(discoveredMap.values());

  // Save discovered contacts into the database
  for (const contact of contactsList) {
    const existing = await prisma.contact.findFirst({
      where: {
        opportunityId: opportunity.id,
        email: contact.email,
      },
    });

    if (!existing) {
      await prisma.contact.create({
        data: {
          opportunityId: opportunity.id,
          email: contact.email,
          name: contact.name,
          position: contact.role,
          sourceUrl: contact.source,
          confidenceLevel: contact.confidence >= 70 ? 'high' : contact.confidence >= 40 ? 'medium' : 'low',
        },
      });
    }
  }

  if (contactsList.length > 0) {
    await prisma.backlinkOpportunity.update({
      where: { id: opportunity.id },
      data: { contactDiscovered: true },
    });
  }

  return contactsList;
}
