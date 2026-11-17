import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }));

const SECRET = 'f'.repeat(40);
beforeEach(async () => {
  process.env.FORM_SIGNING_SECRET = SECRET;
  process.env.REVALIDATE_SECRET = 'r'.repeat(40);
  delete process.env.LARAVEL_API_URL;
  delete process.env.FORM_WEBHOOK_URL;
  (await import('@/lib/env')).resetEnvCache();
});

const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:3000', host: 'localhost:3000', ...headers }, body: JSON.stringify(body) });

describe('POST /api/enquiries', () => {
  it('rejects cross-site posts', async () => {
    const { POST } = await import('@/app/api/enquiries/route');
    const res = await POST(post('http://localhost:3000/api/enquiries/', {}, { origin: 'https://evil.example' }));
    expect(res.status).toBe(403);
  });
  it('rejects a missing or fresh form token', async () => {
    const { POST } = await import('@/app/api/enquiries/route');
    const { issueFormToken } = await import('@/lib/security/signing');
    expect((await POST(post('http://localhost:3000/api/enquiries/', { name: 'A', email: 'a@b.co' }))).status).toBe(400);
    expect((await POST(post('http://localhost:3000/api/enquiries/', { name: 'A', email: 'a@b.co', formToken: issueFormToken(SECRET) }))).status).toBe(400);
  });
  it('hands a valid enquiry to WhatsApp when no backend is configured', async () => {
    const { POST } = await import('@/app/api/enquiries/route');
    const { issueFormToken } = await import('@/lib/security/signing');
    const res = await POST(post('http://localhost:3000/api/enquiries/', { name: 'Ann', email: 'ann@example.com', msg: 'Two divers', formToken: issueFormToken(SECRET, Date.now() - 5000) }));
    const j = await res.json();
    expect(res.status).toBe(200);
    expect(j.whatsapp).toMatch(/^https:\/\/wa\.me\/94776636590\?text=/);
  });
  it('silently accepts honeypot submissions', async () => {
    const { POST } = await import('@/app/api/enquiries/route');
    const res = await POST(post('http://localhost:3000/api/enquiries/', { company: 'spam inc' }));
    expect(await res.json()).toEqual({ ok: true });
  });
});

describe('POST /api/revalidate', () => {
  it('requires a valid signature', async () => {
    const { POST } = await import('@/app/api/revalidate/route');
    const res = await POST(new Request('http://localhost:3000/api/revalidate/', { method: 'POST', body: '{"all":true}', headers: { 'x-kdc-timestamp': String(Math.floor(Date.now() / 1000)), 'x-kdc-signature': 'sha256=00' } }));
    expect(res.status).toBe(401);
  });
  it('revalidates signed tags', async () => {
    const { POST } = await import('@/app/api/revalidate/route');
    const { hmacHex } = await import('@/lib/security/signing');
    const body = '{"template":"activity","variant":"kayak"}';
    const ts = String(Math.floor(Date.now() / 1000));
    const res = await POST(new Request('http://localhost:3000/api/revalidate/', { method: 'POST', body, headers: { 'x-kdc-timestamp': ts, 'x-kdc-signature': 'sha256=' + hmacHex('r'.repeat(40), `${ts}.${body}`) } }));
    expect(await res.json()).toEqual({ ok: true, revalidated: ['content:activity:kayak'] });
  });
});
