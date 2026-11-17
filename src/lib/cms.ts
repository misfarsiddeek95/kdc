import 'server-only';
import { z } from 'zod';
import { env, laravelEnabled } from '@/lib/env';
import { logger } from '@/lib/logger';

/**
 * Optional Laravel CMS content overrides.
 *
 * Every page's content is bundled with the site (compiled from the design),
 * so it runs on Vercel with no backend. When CMS_CONTENT=on and the Laravel
 * API is configured, the content for a template can be replaced by
 * GET /api/v1/content/{template}[/{variant}] -> { data: { ...same shape as renderVals() } }.
 * Anything missing, invalid or unreachable falls back to the bundled content.
 */
const SLUG = /^[a-z0-9-]{1,64}$/;
const contentSchema = z.object({ data: z.record(z.string(), z.unknown()) });

export const CONTENT_REVALIDATE = 3600;

export function contentKey(template: string, props: Record<string, unknown>): { slug: string; variant?: string } {
  const slug = template.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  const variantProp = ['activity', 'course', 'programme', 'centre', 'doc', 'variant'].find((k) => typeof props[k] === 'string');
  const variant = variantProp ? String(props[variantProp]).toLowerCase() : undefined;
  return { slug, variant };
}

export async function cmsContent(template: string, props: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  if (env().CMS_CONTENT !== 'on' || !laravelEnabled()) return null;
  const { slug, variant } = contentKey(template, props);
  if (!SLUG.test(slug) || (variant && !SLUG.test(variant))) return null;
  const e = env();
  const url = new URL(`/api/v1/content/${slug}${variant ? `/${variant}` : ''}`, e.LARAVEL_API_URL);
  try {
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${e.LARAVEL_API_TOKEN}`, accept: 'application/json' },
      next: { revalidate: CONTENT_REVALIDATE, tags: ['cms', `content:${slug}`, ...(variant ? [`content:${slug}:${variant}`] : [])] },
      signal: AbortSignal.timeout(e.LARAVEL_API_TIMEOUT_MS),
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      logger.warn('cms.unavailable', { status: res.status, slug });
      return null;
    }
    const parsed = contentSchema.safeParse(await res.json());
    if (!parsed.success) {
      logger.error('cms.invalid_response', { slug, issues: parsed.error.issues.length });
      return null;
    }
    return parsed.data.data;
  } catch (err) {
    logger.warn('cms.unreachable', { slug, error: String(err) });
    return null;
  }
}

/**
 * Merge CMS values over the bundled ones. Only plain data is accepted from
 * the CMS: keys whose bundled value is a function (event handlers) are kept.
 */
export function mergeContent(bundled: Record<string, unknown>, cms: Record<string, unknown> | null): Record<string, unknown> {
  if (!cms) return bundled;
  const out: Record<string, unknown> = { ...bundled };
  for (const [k, v] of Object.entries(cms)) if (typeof bundled[k] !== 'function') out[k] = v;
  return out;
}
