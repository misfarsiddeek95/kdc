import { revalidateTag } from 'next/cache';
import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { tagsFor, webhookSchema } from '@/lib/revalidation';
import { clientIp } from '@/lib/security/client-ip';
import { webhookLimiter } from '@/lib/security/rate-limit';
import { verifyWebhookSignature } from '@/lib/security/signing';

export const dynamic = 'force-dynamic';

/** Signed webhook from Laravel: POST { tags } | { template, variant? } | { all: true }. */
export async function POST(req: Request) {
  const secret = env().REVALIDATE_SECRET;
  if (!secret) return Response.json({ ok: false }, { status: 404 });
  if (!webhookLimiter.check(clientIp(req.headers)).ok) return Response.json({ ok: false }, { status: 429 });
  const body = await req.text();
  if (body.length > 8192) return Response.json({ ok: false }, { status: 413 });
  if (!verifyWebhookSignature(secret, body, req.headers.get('x-kdc-timestamp'), req.headers.get('x-kdc-signature'))) {
    logger.warn('revalidate.bad_signature');
    return Response.json({ ok: false }, { status: 401 });
  }
  let parsed;
  try {
    parsed = webhookSchema.safeParse(JSON.parse(body));
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (!parsed.success) return Response.json({ ok: false }, { status: 422 });
  const tags = tagsFor(parsed.data);
  for (const tag of tags) revalidateTag(tag, parsed.data.mode === 'background' ? 'max' : { expire: 0 });
  logger.info('revalidate.ok', { tags });
  return Response.json({ ok: true, revalidated: tags });
}
