import { deliverEnquiry } from '@/lib/forms/deliver';
import { guardSubmission } from '@/lib/forms/guard';
import { enquirySchema, fieldErrors } from '@/lib/forms/schemas';
import { logger } from '@/lib/logger';
import { looksLikeSpam } from '@/lib/security/text';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });

export async function POST(req: Request) {
  const g = await guardSubmission(req, 'enquiry');
  if (!g.ok) return json({ ok: false, message: g.message }, g.status, g.headers);
  if (g.honeypot) return json({ ok: true });
  const parsed = enquirySchema.safeParse(g.body);
  if (!parsed.success) return json({ ok: false, message: parsed.error.issues[0]?.message ?? 'Please check the form.', fieldErrors: fieldErrors(parsed.error) }, 422);
  if (looksLikeSpam(parsed.data.msg)) {
    logger.info('forms.spam', { action: 'enquiry' });
    return json({ ok: true });
  }
  const d = await deliverEnquiry(parsed.data);
  if (!d.ok) return json({ ok: false, message: d.message, fieldErrors: d.fieldErrors }, d.status);
  logger.info('forms.enquiry_sent', { via: d.whatsapp ? 'whatsapp' : 'server' });
  return json({ ok: true, reference: d.reference, whatsapp: d.whatsapp });
}
