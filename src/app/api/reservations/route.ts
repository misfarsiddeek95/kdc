import { deliverReservation } from '@/lib/forms/deliver';
import { guardSubmission } from '@/lib/forms/guard';
import { fieldErrors, reservationSchema } from '@/lib/forms/schemas';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });

export async function POST(req: Request) {
  const g = await guardSubmission(req, 'reservation');
  if (!g.ok) return json({ ok: false, message: g.message }, g.status, g.headers);
  if (g.honeypot) return json({ ok: true });
  const parsed = reservationSchema.safeParse(g.body);
  if (!parsed.success) return json({ ok: false, message: parsed.error.issues[0]?.message ?? 'Please check your details.', fieldErrors: fieldErrors(parsed.error) }, 422);
  const d = await deliverReservation(parsed.data);
  if (!d.ok) return json({ ok: false, message: d.message, fieldErrors: d.fieldErrors }, d.status);
  logger.info('forms.reservation_sent', { via: d.whatsapp ? 'whatsapp' : 'server', activity: parsed.data.activity });
  return json({ ok: true, reference: d.reference, whatsapp: d.whatsapp });
}
