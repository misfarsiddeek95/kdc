import type { MetadataRoute } from 'next';
import { ROUTES } from '@/lib/routes';
import { absoluteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return ROUTES.filter((r) => !r.noindex).map((r) => ({
    url: absoluteUrl(r.path),
    lastModified: now,
    changeFrequency: r.path === '/' ? 'weekly' : 'monthly',
    priority: r.path === '/' ? 1 : r.path.split('/').length <= 3 ? 0.8 : 0.6,
  }));
}
