import { createHmac, timingSafeEqual } from 'node:crypto';

export function hmacHex(secret: string, data: string): string {
  return createHmac('sha256', secret).update(data).digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  if (!/^[0-9a-f]+$/i.test(a) || !/^[0-9a-f]+$/i.test(b) || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

/** Webhook signature: sha256=HMAC(secret, `${timestamp}.${body}`), 5-minute window. */
export function verifyWebhookSignature(secret: string, body: string, timestamp: string | null, signature: string | null, now = Date.now(), toleranceSec = 300): boolean {
  if (!timestamp || !signature || !/^\d{9,12}$/.test(timestamp)) return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > toleranceSec) return false;
  const sig = signature.startsWith('sha256=') ? signature.slice(7) : signature;
  return safeEqualHex(hmacHex(secret, `${timestamp}.${body}`), sig);
}

/** Form token: `${issuedAtMs}.${hmac}`. Proves the form was loaded from this site a few seconds ago. */
export function issueFormToken(secret: string, now = Date.now()): string {
  return `${now}.${hmacHex(secret, `form.${now}`)}`;
}

export type FormTokenCheck = 'ok' | 'invalid' | 'too_fast' | 'expired';
export function checkFormToken(secret: string, token: unknown, now = Date.now(), minMs = 3000, maxMs = 6 * 60 * 60 * 1000): FormTokenCheck {
  if (typeof token !== 'string' || token.length > 200) return 'invalid';
  const [ts, mac] = token.split('.');
  if (!ts || !mac || !/^\d{12,14}$/.test(ts)) return 'invalid';
  if (!safeEqualHex(hmacHex(secret, `form.${ts}`), mac)) return 'invalid';
  const age = now - Number(ts);
  if (age < minMs) return 'too_fast';
  if (age > maxMs) return 'expired';
  return 'ok';
}
