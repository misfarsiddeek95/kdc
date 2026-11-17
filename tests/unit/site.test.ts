import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveHref } from '@/dc/runtime';
import { mergeContent, contentKey } from '@/lib/cms';
import { enquirySchema, reservationSchema } from '@/lib/forms/schemas';
import { tagsFor, webhookSchema } from '@/lib/revalidation';
import { ROUTES } from '@/lib/routes';
import { serializeJsonLd } from '@/lib/seo';

describe('design links', () => {
  it('maps design files to routes and drops unsafe schemes', () => {
    expect(resolveHref('Contact.dc.html#enquire')).toBe('/contact/#enquire');
    expect(resolveHref('ActKayak.dc.html')).toBe('/tours/kayaking/');
    expect(resolveHref('#main')).toBe('#main');
    expect(resolveHref('https://wa.me/94776636590')).toBe('https://wa.me/94776636590');
    expect(resolveHref('javascript:alert(1)')).toBeUndefined();
    expect(resolveHref('//evil.example')).toBeUndefined();
    expect(resolveHref(undefined)).toBeUndefined();
  });
});

describe('compiled routes', () => {
  it('has unique paths, titles and descriptions for every indexable page', () => {
    const paths = ROUTES.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain('/');
    expect(paths).toContain('/book/');
    for (const r of ROUTES.filter((x) => !x.noindex)) {
      expect(r.title.length, r.path).toBeGreaterThan(10);
      expect(r.description.length, r.path).toBeGreaterThan(50);
    }
  });
  it('contains no internal review markers or design-tool links', () => {
    const dir = path.resolve(__dirname, '../../src/dc/gen');
    const all = fs.readdirSync(dir).filter((f) => f.endsWith('.tsx')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
    const logic = fs.readdirSync(path.join(dir, 'logic')).map((f) => fs.readFileSync(path.join(dir, 'logic', f), 'utf8')).join('\n');
    for (const marker of ['[TIME]', '[DATE]', '[NUMBER]', '[REVIEWER NAME]', '[DRAFT FOR KDC', 'LEGAL ADVISER', '/_blob/', '20261017']) {
      expect(all + logic, marker).not.toContain(marker);
    }
  });
});

describe('cms', () => {
  it('keeps bundled event handlers and builds content keys', () => {
    const fn = () => {};
    expect(mergeContent({ a: 1, onPick: fn }, { a: 2, onPick: 'x' })).toEqual({ a: 2, onPick: fn });
    expect(contentKey('PadiCourse', { course: 'deep' })).toEqual({ slug: 'padi-course', variant: 'deep' });
  });
  it('validates revalidation webhooks', () => {
    expect(tagsFor(webhookSchema.parse({ template: 'activity', variant: 'kayak' }))).toEqual(['content:activity:kayak']);
    expect(webhookSchema.safeParse({ tags: ['BAD TAG'] }).success).toBe(false);
  });
});

describe('forms', () => {
  it('validates and cleans enquiries', () => {
    const ok = enquirySchema.parse({ name: ' Ann‮ ', email: 'ann@example.com', msg: 'Hi' });
    expect(ok.name).toBe('Ann');
    expect(enquirySchema.safeParse({ name: '', email: 'x' }).success).toBe(false);
  });
  it('requires terms, a future date and a matching group', () => {
    const d = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const base = { activity: 'fun', centre: 'trinco', divers: 1, date: d, slot: 'am', med: 'no', pay: 'deposit', others: [], f: { first: 'A', last: 'B', email: 'a@b.co', phone: '+44 7700 900123', pickup: 'hotel', terms: true } };
    expect(reservationSchema.safeParse(base).success).toBe(true);
    expect(reservationSchema.safeParse({ ...base, f: { ...base.f, terms: false } }).success).toBe(false);
    expect(reservationSchema.safeParse({ ...base, date: '2020-01-01' }).success).toBe(false);
    expect(reservationSchema.safeParse({ ...base, divers: 2 }).success).toBe(false);
  });
});

describe('json-ld', () => {
  it('escapes characters that could close the script tag', () => {
    expect(serializeJsonLd('{"a":"</script><b>&"}')).not.toMatch(/<|>|&/);
  });
});
