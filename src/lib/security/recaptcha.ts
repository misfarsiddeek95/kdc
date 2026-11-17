import { env } from '@/lib/env';
import { logger } from '@/lib/logger';

/** Verifies a reCAPTCHA v3 token when RECAPTCHA_SECRET_KEY is set; otherwise passes. Fails closed on errors. */
export async function verifyRecaptcha(token: unknown, action: string, ip?: string): Promise<boolean> {
  const { RECAPTCHA_SECRET_KEY: secret, RECAPTCHA_MIN_SCORE: min } = env();
  if (!secret) return true;
  if (typeof token !== 'string' || token.length < 10 || token.length > 4000) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, ...(ip && ip !== 'unknown' ? { remoteip: ip } : {}) });
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(5000), cache: 'no-store' });
    const j = (await res.json()) as { success?: boolean; score?: number; action?: string };
    return Boolean(j.success && j.action === action && (j.score ?? 0) >= min);
  } catch (e) {
    logger.warn('recaptcha.unavailable', { error: String(e) });
    return false;
  }
}
