import { OpportunityType } from '@prisma/client';
import { getOpenAIClient } from './openai.service';
import { logger } from '../../utils/logger';

export interface GeneratedEmail {
  subject: string;
  bodyHtml: string;
  bodyText: string;
}

export interface EmailGenerationContext {
  opportunityType: OpportunityType;
  targetDomain: string;
  targetUrl: string;
  pageTitle?: string | null;
  contactName?: string | null;
  clientName: string;
  clientWebsite: string;
  targetKeyword?: string | null;
  senderName?: string | null;
  organizationId: string;
}

export async function generateOutreachEmail(ctx: EmailGenerationContext): Promise<GeneratedEmail> {
  const openai = await getOpenAIClient(ctx.organizationId);

  const contactGreeting = ctx.contactName ? `Hi ${ctx.contactName},` : 'Hello there,';
  const senderSignature = ctx.senderName ? ctx.senderName : `The ${ctx.clientName} Team`;

  if (openai) {
    try {
      const prompt = buildAIPrompt(ctx, contactGreeting, senderSignature);
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are a world-class SEO outreach specialist. Write personalized, compelling, non-spammy outreach emails.
Return a valid JSON object matching:
{
  "subject": "Email subject line",
  "bodyHtml": "<p>HTML formatted email body</p>",
  "bodyText": "Plain text email body"
}`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.4,
      });

      const parsed = JSON.parse(completion.choices[0]?.message?.content || '{}');
      if (parsed.subject && parsed.bodyText) {
        return {
          subject: parsed.subject,
          bodyHtml: parsed.bodyHtml || `<p>${parsed.bodyText.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`,
          bodyText: parsed.bodyText,
        };
      }
    } catch (err: any) {
      logger.warn(`AI email generation failed: ${err.message}. Using template fallback.`);
    }
  }

  return generateTemplateFallback(ctx, contactGreeting, senderSignature);
}

function buildAIPrompt(ctx: EmailGenerationContext, greeting: string, signature: string): string {
  return `Write an outreach email for:
Type: ${ctx.opportunityType}
Target Page: ${ctx.pageTitle || ctx.targetDomain} (${ctx.targetUrl})
Client Name: ${ctx.clientName} (${ctx.clientWebsite})
Relevant Topic / Keyword: ${ctx.targetKeyword || 'industry best practices'}
Greeting: ${greeting}
Sign-off: Best regards, ${signature}

Ensure the tone is warm, professional, authentic, value-driven, and clearly states why this collaboration benefits their audience.`;
}

function generateTemplateFallback(
  ctx: EmailGenerationContext,
  greeting: string,
  signature: string
): GeneratedEmail {
  const pageRef = ctx.pageTitle ? `your article on "${ctx.pageTitle}"` : `your website (${ctx.targetDomain})`;
  let subject = '';
  let body = '';

  switch (ctx.opportunityType) {
    case OpportunityType.GUEST_POST:
      subject = `Content Contribution Idea for ${ctx.targetDomain}`;
      body = `${greeting}

I have been following ${ctx.targetDomain} and really enjoyed ${pageRef}.

I am reaching out from ${ctx.clientName} (${ctx.clientWebsite}). We specialize in ${ctx.targetKeyword || 'this space'} and have put together practical insights on upcoming industry trends that I believe your readers would find very valuable.

Would you be open to an exclusive guest contribution or editorial piece for your blog? We would be delighted to write an original, comprehensive article tailored to your editorial guidelines.

Let me know if this sounds interesting, and I can send over 2-3 specific headline ideas!

Best regards,
${signature}`;
      break;

    case OpportunityType.RESOURCE_PAGE:
      subject = `Resource Suggestion for ${ctx.targetDomain}`;
      body = `${greeting}

I came across ${pageRef} and wanted to thank you for curating such a helpful resource list for your audience.

I noticed you recommend tools and resources in the ${ctx.targetKeyword || 'industry'} domain. At ${ctx.clientName} (${ctx.clientWebsite}), we recently released an in-depth guide and tool that addresses common challenges in this area.

Given its relevance to your audience, do you think it might make a worthy addition to your resource page?

Either way, thank you for putting together such great content!

Best regards,
${signature}`;
      break;

    case OpportunityType.BROKEN_LINK:
      subject = `Quick note regarding broken link on ${ctx.targetDomain}`;
      body = `${greeting}

I was reading through ${pageRef} and noticed one of the external links appears to be broken or no longer active.

Since we recently published an updated, comprehensive guide on ${ctx.targetKeyword || 'this topic'} at ${ctx.clientWebsite}, I thought it might serve as a seamless replacement if you decide to update the post.

Hope this helps keep your page up to date!

Best regards,
${signature}`;
      break;

    case OpportunityType.UNLINKED_MENTION:
      subject = `Thank you for mentioning ${ctx.clientName}!`;
      body = `${greeting}

I saw that you recently mentioned ${ctx.clientName} in ${pageRef}. Thank you so much for the shoutout!

I was wondering if it might be possible to turn that mention into a clickable link to ${ctx.clientWebsite} so your readers can easily find us if they wish to learn more?

Regardless, we truly appreciate your coverage and support.

Best regards,
${signature}`;
      break;

    case OpportunityType.EDITORIAL:
    case OpportunityType.EDITORIAL:
    default:
      subject = `Collaboration inquiry with ${ctx.clientName}`;
      body = `${greeting}

I came across ${pageRef} and love your coverage of the ${ctx.targetKeyword || 'industry'} space.

I'm reaching out on behalf of ${ctx.clientName} (${ctx.clientWebsite}). We would love to explore an editorial feature, interview, or product review opportunity with you.

Would you be open to a quick chat or receiving review materials/data?

Looking forward to hearing from you.

Best regards,
${signature}`;
      break;
  }

  const bodyHtml = `<p>${body.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`;

  return {
    subject,
    bodyHtml,
    bodyText: body,
  };
}
