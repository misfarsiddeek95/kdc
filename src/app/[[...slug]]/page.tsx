import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageView } from '@/components/PageView';
import { findRoute, pathFromSlug, ROUTES, slugFromPath } from '@/lib/routes';
import { routeMetadata } from '@/lib/seo';

type Props = { params: Promise<{ slug?: string[] }> };

// Every page is pre-rendered at build; ISR refreshes CMS content and the booking calendar hourly.
export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return ROUTES.map((r) => ({ slug: slugFromPath(r.path) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const route = findRoute(pathFromSlug((await params).slug));
  return route ? routeMetadata(route) : {};
}

export default async function Page({ params }: Props) {
  const route = findRoute(pathFromSlug((await params).slug));
  if (!route) notFound();
  return <PageView route={route} />;
}
