import OpenAI from 'openai';
import { prisma } from '../../config/prisma';
import { decrypt } from '../../utils/encryption';
import { config } from '../../config';

export async function getOpenAIClient(organizationId: string): Promise<OpenAI | null> {
  try {
    const cred = await prisma.integrationCredential.findUnique({
      where: { organizationId_provider: { organizationId, provider: 'openai' } },
    });
    if (cred && cred.isActive) {
      const data = JSON.parse(decrypt(cred.encryptedData, config.ENCRYPTION_KEY));
      if (data?.apiKey) {
        return new OpenAI({ apiKey: data.apiKey });
      }
    }
  } catch (error) {
    // If decryption or DB lookup fails, fall through to env check
  }

  // Fallback to environment variable if available
  if (process.env.OPENAI_API_KEY) {
    return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  return null;
}