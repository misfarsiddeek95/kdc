import 'server-only';
import { formSecret } from '@/lib/env';
import { logger } from '@/lib/logger';
import { clientIp } from '@/lib/security/client-ip';
import { formLimiter } from '@/lib/security/rate-limit';
import { verifyRecaptcha } from '@/lib/security/recaptcha';
import { checkFormToken } from '@/lib/security/signing';
import { SITE_URL } from '@/lib/site';

const MAX_BODY = 32 * 1024;

export type Guarded = { ok: true; body: Record<string, unknown>; ip: string; honeypot: boolean } | { ok: false; status: number; message: string; headers?: Record<string, string> };

/** Same-origin check: browsers always send Origin on cross-site POSTs. */
function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return req.headers.get('sec-fetch-site') === 'same-origin';
  try {
    const o = new URL(origin);
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    return o.host === host || o.origin === new URL(SITE_URL).origin;
  } catch {
    return false;
  }
}

export async function guardSubmission(req: Request, action: string): Promise<Guarded> {
  if (!sameOrigin(req)) return { ok: false, status: 403, message: 'Forbidden' };
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return { ok: false, status: 415, message: 'Unsupported content type' };
  const len = Number(req.headers.get('content-length') ?? '0');
  if (len > MAX_BODY) return { ok: false, status: 413, message: 'Too large' };

  const ip = clientIp(req.headers);
  const rl = formLimiter.check(`${action}:${ip}`);
  if (!rl.ok) return { ok: false, status: 429, message: 'Too many messages from your connection. Please wait a few minutes or message us on WhatsApp.', headers: { 'retry-after': String(rl.retryAfter) } };

  const raw = await req.text();
  if (raw.length > MAX_BODY) return { ok: false, status: 413, message: 'Too large' };
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    body = parsed as Record<string, unknown>;
  } catch {
    return { ok: false, status: 400, message: 'Bad request' };
  }

  // Honeypot filled: pretend success, deliver nothing.
  if (typeof body.company === 'string' && body.company.trim() !== '') {
    logger.info('forms.honeypot', { action });
    return { ok: true, body, ip, honeypot: true };
  }
  const tok = checkFormToken(formSecret(), body.formToken);
  if (tok !== 'ok') {
    logger.info('forms.token_rejected', { action, reason: tok });
    return { ok: false, status: 400, message: tok === 'expired' ? 'This page has been open a long time. Please reload it and try again.' : 'Please wait a moment and try again.' };
  }
  if (!(await verifyRecaptcha(body.recaptchaToken, action, ip))) return { ok: false, status: 400, message: 'We couldn’t verify that you’re not a robot. Please try again or message us on WhatsApp.' };
  return { ok: true, body, ip, honeypot: false };
}
