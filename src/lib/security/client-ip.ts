import { isIP } from 'node:net';

type Mode = 'vercel' | 'cloudflare' | 'proxy' | 'none';

/** Best-effort client IP, trusting only the headers the hosting platform sets. */
export function clientIp(headers: Headers, mode?: Mode): string {
  const m: Mode = mode ?? (process.env.TRUST_PROXY as Mode | undefined) ?? (process.env.VERCEL ? 'vercel' : 'none');
  let candidate: string | null = null;
  if (m === 'cloudflare') candidate = headers.get('cf-connecting-ip');
  else if (m === 'vercel') candidate = headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0] ?? null;
  else if (m === 'proxy') candidate = headers.get('x-forwarded-for')?.split(',')[0] ?? headers.get('x-real-ip');
  const ip = candidate?.trim() ?? '';
  return isIP(ip) ? ip : 'unknown';
}
