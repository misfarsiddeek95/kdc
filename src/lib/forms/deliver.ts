import 'server-only';
import { randomUUID } from 'node:crypto';
import { env, laravelEnabled } from '@/lib/env';
import { logger } from '@/lib/logger';
import { hmacHex } from '@/lib/security/signing';
import { whatsappUrl } from '@/lib/site';
import type { Enquiry, Reservation } from './schemas';

export type Delivery = { ok: true; reference?: string; whatsapp?: string } | { ok: false; status: number; message: string; fieldErrors?: Record<string, string[]> };

const snake = (s: string) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
function toSnake(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(toSnake);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [snake(k), toSnake(x)]));
  return v;
}

function reference(prefix: string) {
  const d = new Date();
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, '');
  return `${prefix}-${ymd}-${randomUUID().slice(0, 4).toUpperCase()}`;
}

async function toLaravel(path: string, body: unknown): Promise<Delivery> {
  const e = env();
  try {
    const res = await fetch(new URL(path, e.LARAVEL_API_URL).toString(), {
      method: 'POST',
      headers: {
        authorization: `Bearer ${e.LARAVEL_API_TOKEN}`,
        accept: 'application/json',
        'content-type': 'application/json',
        'idempotency-key': randomUUID(),
        'x-requested-with': 'XMLHttpRequest',
      },
      body: JSON.stringify(toSnake(body)),
      signal: AbortSignal.timeout(e.LARAVEL_API_TIMEOUT_MS),
      cache: 'no-store',
    });
    const j = (await res.json().catch(() => ({}))) as { data?: { reference?: string }; message?: string; errors?: Record<string, string[]> };
    if (res.ok) return { ok: true, reference: j.data?.reference };
    if (res.status === 422) return { ok: false, status: 422, message: j.message ?? 'Please check the highlighted fields.', fieldErrors: j.errors };
    if (res.status === 429) return { ok: false, status: 429, message: 'Too many requests. Please wait a few minutes.' };
    logger.error('forms.laravel_error', { status: res.status, path });
    return { ok: false, status: 502, message: 'Our booking system is busy. Please try again or message us on WhatsApp.' };
  } catch (err) {
    logger.error('forms.laravel_unreachable', { error: String(err), path });
    return { ok: false, status: 503, message: 'Our booking system is unreachable. Please message us on WhatsApp.' };
  }
}

async function toWebhook(type: string, ref: string, data: unknown): Promise<Delivery> {
  const e = env();
  const body = JSON.stringify({ type, reference: ref, submittedAt: new Date().toISOString(), data });
  const ts = Math.floor(Date.now() / 1000).toString();
  try {
    const res = await fetch(e.FORM_WEBHOOK_URL!, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(e.FORM_WEBHOOK_SECRET ? { 'x-kdc-timestamp': ts, 'x-kdc-signature': 'sha256=' + hmacHex(e.FORM_WEBHOOK_SECRET, `${ts}.${body}`) } : {}),
      },
      body,
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (res.ok) return { ok: true, reference: ref };
    logger.error('forms.webhook_error', { status: res.status });
  } catch (err) {
    logger.error('forms.webhook_unreachable', { error: String(err) });
  }
  return { ok: false, status: 502, message: 'Sorry, that didn’t send. Please message us on WhatsApp.' };
}

const ACT: Record<string, string> = { dsd: 'Discover Scuba Diving', fun: 'Fun dives', multi: '5-day dive package', ow: 'PADI Open Water Diver', aow: 'PADI Advanced Open Water', snorkel: 'Snorkelling trip', whale: 'Whale and dolphin watching', kite: 'Kitesurfing', kayak: 'Kayaking', lagoon: 'Lagoon trip', island: 'Island trip', glass: 'Glass-bottom boat', cooking: 'Village cooking' };

export function enquiryWhatsappText(q: Enquiry): string {
  return [`Hi KDC, I'm ${q.name}.`, q.topic && `Topic: ${q.topic}`, q.centre && `Centre: ${q.centre}`, q.msg, `Email: ${q.email}`].filter(Boolean).join('\n');
}
export function reservationWhatsappText(r: Reservation): string {
  const f = r.f;
  return [
    `Hi KDC, I'd like to book: ${ACT[r.activity] ?? r.activity}`,
    `Centre: ${r.centre === 'kalpitiya' ? 'Kalpitiya' : 'Trincomalee'} · Date: ${r.date}${r.slot === 'pm' ? ' (afternoon)' : ''} · People: ${r.divers}`,
    `Name: ${f.first} ${f.last} · ${f.email} · ${f.phone}`,
    f.level && `Level: ${f.level}${f.logged ? `, ${f.logged} dives` : ''}`,
    `Pick-up: ${f.pickup === 'hotel' ? f.hotel || 'my hotel' : f.pickup}${f.flight ? ` · flight ${f.flight}` : ''}`,
    r.med === 'yes' ? 'Medical: a doctor’s sign-off is needed' : '',
    f.notes,
  ].filter(Boolean).join('\n');
}

export async function deliverEnquiry(q: Enquiry): Promise<Delivery> {
  if (laravelEnabled()) return toLaravel('/api/v1/enquiries', { ...q, message: q.msg, msg: undefined, source: 'website' });
  if (env().FORM_WEBHOOK_URL) return toWebhook('enquiry', reference('KDC-Q'), q);
  return { ok: true, whatsapp: whatsappUrl(enquiryWhatsappText(q)) };
}

export async function deliverReservation(r: Reservation): Promise<Delivery> {
  if (laravelEnabled()) return toLaravel('/api/v1/reservations', { ...r, source: 'website' });
  if (env().FORM_WEBHOOK_URL) return toWebhook('reservation', reference('KDC'), r);
  return { ok: true, whatsapp: whatsappUrl(reservationWhatsappText(r)) };
}
