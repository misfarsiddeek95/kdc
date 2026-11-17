import { z } from 'zod';
import { cleanText } from '@/lib/security/text';

const text = (max: number) => z.preprocess((v) => cleanText(v, max), z.string().max(max));
const required = (max: number, msg: string) => z.preprocess((v) => cleanText(v, max), z.string().min(1, msg).max(max));
const email = z.preprocess((v) => cleanText(v, 254), z.email('Please enter a valid email address'));
const phone = z.preprocess((v) => cleanText(v, 40), z.string().max(40).regex(/^[+()\d\s.-]*$/, 'Please use digits, spaces and + only'));

export const enquirySchema = z.object({
  name: required(120, 'Please tell us your name'),
  email,
  phone: phone.optional().default(''),
  topic: text(80).optional().default(''),
  centre: text(80).optional().default(''),
  msg: text(4000).optional().default(''),
});
export type Enquiry = z.infer<typeof enquirySchema>;

export const ACTIVITIES = ['dsd', 'fun', 'multi', 'ow', 'aow', 'snorkel', 'whale', 'kite', 'kayak', 'lagoon', 'island', 'glass', 'cooking'] as const;
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a date');

export const reservationSchema = z
  .object({
    activity: z.enum(ACTIVITIES, 'Please choose an activity'),
    centre: z.enum(['kalpitiya', 'trinco']),
    divers: z.coerce.number().int().min(1).max(10),
    date: isoDate,
    slot: z.enum(['am', 'pm']).nullable().optional(),
    med: z.enum(['no', 'yes']),
    pay: z.enum(['deposit', 'centre']),
    f: z.object({
      first: required(80, 'Please add your first name'),
      last: required(80, 'Please add your last name'),
      email,
      phone: phone.refine((v) => v.replace(/\D/g, '').length >= 6, 'Please add a phone or WhatsApp number'),
      country: text(80).default(''),
      hotel: text(160).default(''),
      pickup: z.enum(['hotel', 'cmb', 'other', 'none']),
      flight: text(40).default(''),
      arrive: text(20).default(''),
      back: text(80).default(''),
      level: text(80).default(''),
      cert: text(60).default(''),
      logged: text(10).default(''),
      lastDive: text(10).default(''),
      wetsuit: text(10).default(''),
      bcd: text(10).default(''),
      fins: text(10).default(''),
      gear: text(80).default(''),
      notes: text(2000).default(''),
      terms: z.literal(true, 'Please accept the booking terms'),
      updates: z.boolean().default(false),
    }),
    others: z.array(z.object({ name: text(120).default(''), level: text(80).default('') })).max(9).default([]),
  })
  .superRefine((r, ctx) => {
    const d = new Date(r.date + 'T00:00:00Z');
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (Number.isNaN(d.getTime()) || d < today || d.getTime() - today.getTime() > 400 * 86400000) {
      ctx.addIssue({ code: 'custom', path: ['date'], message: 'Please choose a date in the next year' });
    }
    if (r.others.length !== r.divers - 1) ctx.addIssue({ code: 'custom', path: ['others'], message: 'Group size does not match' });
  });
export type Reservation = z.infer<typeof reservationSchema>;

export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
