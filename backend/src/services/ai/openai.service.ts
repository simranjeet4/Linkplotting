import OpenAI from 'openai';
import { getIntegrationCredentials } from '../credentials.service';

export async function getOpenAIClient(organizationId: string): Promise<OpenAI | null> {
  try {
    const data = await getIntegrationCredentials<{ apiKey?: string }>(organizationId, 'openai');
    if (data?.apiKey) {
      return new OpenAI({ apiKey: data.apiKey });
    }
  } catch {
    // Fall through to env check
  }

  if (process.env.OPENAI_API_KEY) {
    return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  return null;
}