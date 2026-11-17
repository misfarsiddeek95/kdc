import 'server-only';
import { z } from 'zod';

/**
 * Server-only configuration. Everything is optional so the site runs on
 * Vercel with no backend at all; each feature switches on when its
 * variables are present. Errors name variables, never values.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // Laravel CMS / API (optional)
  LARAVEL_API_URL: z.url().optional(),
  LARAVEL_API_TOKEN: z.string().min(8).optional(),
  LARAVEL_API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(8000),
  CMS_CONTENT: z.enum(['on', 'off']).default('off'),
  // Generic form delivery webhook (optional): Make, Zapier, n8n, Formspree…
  FORM_WEBHOOK_URL: z.url().optional(),
  FORM_WEBHOOK_SECRET: z.string().min(16).optional(),
  // Secrets
  FORM_SIGNING_SECRET: z.string().min(32).optional(),
  REVALIDATE_SECRET: z.string().min(32).optional(),
  RECAPTCHA_SECRET_KEY: z.string().min(10).optional(),
  RECAPTCHA_MIN_SCORE: z.coerce.number().min(0).max(1).default(0.5),
  FORM_RATE_LIMIT: z.coerce.number().int().min(1).max(10000).default(5),
  TRUST_PROXY: z.enum(['vercel', 'cloudflare', 'proxy', 'none']).optional(),
  VERCEL: z.string().optional(),
});

export type Env = z.infer<typeof schema>;
let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const names = [...new Set(parsed.error.issues.map((i) => i.path.join('.')))].join(', ');
    throw new Error(`Invalid environment variables: ${names}`);
  }
  const e = parsed.data;
  if (e.LARAVEL_API_URL && !e.LARAVEL_API_TOKEN) throw new Error('LARAVEL_API_TOKEN is required when LARAVEL_API_URL is set');
  if (e.NODE_ENV === 'production' && e.LARAVEL_API_URL && !e.LARAVEL_API_URL.startsWith('https://') && !process.env.ALLOW_INSECURE_API) {
    throw new Error('LARAVEL_API_URL must use https in production');
  }
  cached = e;
  return e;
}

export const laravelEnabled = () => Boolean(env().LARAVEL_API_URL && env().LARAVEL_API_TOKEN);

/** Signing secret for form tokens. Falls back to a per-deployment value so forms work out of the box. */
export function formSecret(): string {
  return env().FORM_SIGNING_SECRET ?? `kdc-fallback:${process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'local'}`;
}

/** For tests. */
export function resetEnvCache() {
  cached = null;
}
