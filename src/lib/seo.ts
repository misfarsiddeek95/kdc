import type { Metadata } from 'next';
import { absoluteUrl, rehome, SITE_NAME } from '@/lib/site';
import { ogImageUrl, type Route } from '@/lib/routes';

export function routeMetadata(r: Route): Metadata {
  const url = absoluteUrl(r.path);
  const description = r.description.length > 160 ? r.description.slice(0, 157).replace(/\s+\S*$/, '') + '…' : r.description;
  const image = { url: absoluteUrl(ogImageUrl(r.path)), width: 1200, height: 630, alt: r.ogImageAlt ?? `${SITE_NAME}, Sri Lanka` };
  return {
    title: { absolute: r.title },
    description,
    alternates: { canonical: url, languages: { en: url, 'x-default': url } },
    robots: r.noindex ? { index: false, follow: true } : { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_GB', url, title: r.title, description, images: [image] },
    twitter: { card: 'summary_large_image', title: r.title, description, images: [image] },
  };
}

/** The design's JSON-LD graph, re-homed to this deployment and pointed at our OG images. */
export function routeJsonLd(r: Route): string | null {
  if (!r.jsonld) return null;
  const text = rehome(JSON.stringify(r.jsonld)).replace(/"(https?:\/\/[^"]*?)\/images\/og\/[^"]*?\.jpg"/g, (_m, origin: string) => JSON.stringify(origin + ogImageUrl(r.path)));
  return serializeJsonLd(text);
}

/** Escape for safe embedding inside <script type="application/ld+json">. */
export function serializeJsonLd(json: string): string {
  return json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
}
