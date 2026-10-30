import { URL } from 'url';
import net from 'net';
import { z } from 'zod';

/**
 * Checks if an IPv4 or IPv6 address is private, loopback, or cloud metadata
 */
export const isPrivateOrInternalIp = (ip: string): boolean => {
  // Check loopback
  if (ip === '127.0.0.1' || ip === '::1' || ip === '0.0.0.0' || ip === '::') {
    return true;
  }

  // IPv4 private & link-local ranges
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map((p) => parseInt(p, 10));
    const [p0, p1] = parts;

    // 10.0.0.0/8 (Private network)
    if (p0 === 10) return true;

    // 172.16.0.0/12 (Private network: 172.16.0.0 - 172.31.255.255)
    if (p0 === 172 && p1 >= 16 && p1 <= 31) return true;

    // 192.168.0.0/16 (Private network)
    if (p0 === 192 && p1 === 168) return true;

    // 169.254.0.0/16 (Link-local & AWS/GCP/Azure Metadata 169.254.169.254)
    if (p0 === 169 && p1 === 254) return true;

    // 100.64.0.0/10 (Carrier-grade NAT)
    if (p0 === 100 && p1 >= 64 && p1 <= 127) return true;

    // 127.0.0.0/8 (Loopback network)
    if (p0 === 127) return true;
  }

  // IPv6 link-local (fe80::) or unique local (fc00:: / fd00::)
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower.startsWith('fe80:') || lower.startsWith('fc00:') || lower.startsWith('fd00:')) {
      return true;
    }
  }

  return false;
};

/**
 * Validates a target URL against SSRF attacks (Server-Side Request Forgery)
 * Ensures only public http/https URLs are permitted.
 */
export const isSafeUrl = (targetUrl: string): boolean => {
  try {
    const parsed = new URL(targetUrl);

    // Only HTTP and HTTPS protocols allowed
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    // Block localhost and standard loopback hostnames
    if (
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal') ||
      hostname.endsWith('.lan') ||
      hostname.endsWith('.home') ||
      hostname.endsWith('.arpa')
    ) {
      return false;
    }

    // Block direct IP access to private/internal ranges
    if (net.isIP(hostname)) {
      if (isPrivateOrInternalIp(hostname)) {
        return false;
      }
    }

    // Block common cloud metadata services
    if (hostname === 'instance-data' || hostname === 'metadata.google.internal') {
      return false;
    }

    return true;
  } catch {
    return false;
  }
};

/**
 * Extracts clean domain name from URL (removes protocol, www, path, port)
 */
export const extractDomain = (url: string): string => {
  try {
    // Add protocol if missing to allow URL constructor to parse
    const formattedUrl = url.includes('://') ? url : `https://${url}`;
    const parsed = new URL(formattedUrl);
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    // Fallback extraction via regex
    const match = url.replace(/^https?:\/\//i, '').split(/[/:]/)[0];
    return match ? match.toLowerCase().replace(/^www\./, '') : url.toLowerCase();
  }
};

/**
 * Normalizes URL for duplicate detection:
 * - lowercase scheme and host
 * - removes default ports (:80, :443)
 * - strips trailing slash
 * - preserves path and query
 */
export const normalizeUrl = (rawUrl: string): string => {
  try {
    const formatted = rawUrl.includes('://') ? rawUrl : `https://${rawUrl}`;
    const parsed = new URL(formatted);
    parsed.hash = ''; // Drop URL hash anchor
    let normalized = parsed.toString();
    if (normalized.endsWith('/') && parsed.pathname === '/') {
      normalized = normalized.slice(0, -1);
    }
    return normalized;
  } catch {
    return rawUrl.trim();
  }
};

/**
 * Validates standard email address
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim());
};

// ==========================================
// Reusable Zod Validation Schemas
// ==========================================

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const urlSchema = z.string().url('Invalid URL format').refine(isSafeUrl, {
  message: 'URL is invalid or targets private/internal network addresses (SSRF protection)',
});

export const domainSchema = z.string().min(3).regex(/^[a-zA-Z0-9][a-zA-Z0-9-_.]+\.[a-zA-Z]{2,}$/, 'Invalid domain format');

export const uuidSchema = z.string().uuid('Invalid UUID format');
