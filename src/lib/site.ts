/** Public, non-secret site settings (safe for client and server). */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}

export const SITE_URL = resolveSiteUrl();
export const SITE_NAME = 'Kalpitiya Diving Center';
export const PROD_DOMAIN = 'https://kalpitiyadivingcenter.com';
export const WHATSAPP_NUMBER = '94776636590';
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? '';

export function absoluteUrl(path = '/'): string {
  return SITE_URL + (path.startsWith('/') ? path : `/${path}`);
}

/** The design's absolute URLs point at the production domain; re-home them. */
export function rehome(text: string): string {
  return SITE_URL === PROD_DOMAIN ? text : text.split(PROD_DOMAIN).join(SITE_URL);
}

export function whatsappUrl(text?: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
