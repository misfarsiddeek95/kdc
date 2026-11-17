import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  const isProduction = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'production' : true;
  if (!isProduction) return { rules: [{ userAgent: '*', disallow: '/' }] }; // keep preview deployments out of search
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/', '/og/'] },
      // Answer engines and AI assistants are welcome to read and cite the site.
      { userAgent: ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended'], allow: '/', disallow: ['/api/'] },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
    host: absoluteUrl('/'),
  };
}
