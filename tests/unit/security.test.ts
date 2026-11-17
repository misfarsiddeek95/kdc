import { describe, expect, it } from 'vitest';
import { RateLimiter } from '@/lib/security/rate-limit';
import { clientIp } from '@/lib/security/client-ip';
import { checkFormToken, hmacHex, issueFormToken, verifyWebhookSignature } from '@/lib/security/signing';
import { cleanText, looksLikeSpam } from '@/lib/security/text';

const SECRET = 'x'.repeat(40);

describe('form token', () => {
  it('accepts a token after 3 s and rejects too fast, forged and expired ones', () => {
    const t0 = 1_800_000_000_000;
    const tok = issueFormToken(SECRET, t0);
    expect(checkFormToken(SECRET, tok, t0 + 1000)).toBe('too_fast');
    expect(checkFormToken(SECRET, tok, t0 + 4000)).toBe('ok');
    expect(checkFormToken(SECRET, tok, t0 + 7 * 3600_000)).toBe('expired');
    expect(checkFormToken('y'.repeat(40), tok, t0 + 4000)).toBe('invalid');
    expect(checkFormToken(SECRET, `${t0}.deadbeef`, t0 + 4000)).toBe('invalid');
    expect(checkFormToken(SECRET, 42, t0)).toBe('invalid');
  });
});

describe('webhook signature', () => {
  it('verifies sha256 HMAC over timestamp.body within 5 minutes', () => {
    const now = 1_800_000_000_000;
    const ts = String(now / 1000);
    const body = '{"tags":["cms"]}';
    const sig = 'sha256=' + hmacHex(SECRET, `${ts}.${body}`);
    expect(verifyWebhookSignature(SECRET, body, ts, sig, now)).toBe(true);
    expect(verifyWebhookSignature(SECRET, body + ' ', ts, sig, now)).toBe(false);
    expect(verifyWebhookSignature(SECRET, body, ts, sig, now + 301_000)).toBe(false);
    expect(verifyWebhookSignature(SECRET, body, null, sig, now)).toBe(false);
  });
});

describe('rate limiter', () => {
  it('limits per key per window and stays bounded', () => {
    let t = 0;
    const rl = new RateLimiter(2, 1000, 3, () => t);
    expect(rl.check('a').ok).toBe(true);
    expect(rl.check('a').ok).toBe(true);
    expect(rl.check('a').ok).toBe(false);
    expect(rl.check('b').ok).toBe(true);
    t = 1001;
    expect(rl.check('a').ok).toBe(true);
    for (const k of ['c', 'd', 'e', 'f']) rl.check(k);
    expect(rl.check('g').ok).toBe(true);
  });
});

describe('client ip', () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it('trusts only the platform header', () => {
    expect(clientIp(h({ 'x-real-ip': '203.0.113.9', 'x-forwarded-for': '1.1.1.1' }), 'vercel')).toBe('203.0.113.9');
    expect(clientIp(h({ 'cf-connecting-ip': '203.0.113.1', 'x-forwarded-for': '1.1.1.1' }), 'cloudflare')).toBe('203.0.113.1');
    expect(clientIp(h({ 'x-forwarded-for': '1.1.1.1' }), 'none')).toBe('unknown');
    expect(clientIp(h({ 'x-real-ip': 'not-an-ip' }), 'vercel')).toBe('unknown');
  });
});

describe('text', () => {
  it('strips control and bidi characters', () => {
    expect(cleanText('  hi‮there\u0000  ')).toBe('hithere');
    expect(cleanText('a'.repeat(50), 10)).toHaveLength(10);
    expect(cleanText(5)).toBe('');
  });
  it('flags link spam', () => {
    expect(looksLikeSpam('http://a http://b http://c http://d')).toBe(true);
    expect(looksLikeSpam('Two divers in March please')).toBe(false);
  });
});
