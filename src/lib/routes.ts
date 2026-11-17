import data from '@/dc/gen/routes.json';

export type Route = {
  path: string;
  file: string;
  template: string;
  props: Record<string, unknown>;
  client: boolean;
  navActive: string;
  title: string;
  description: string;
  noindex: boolean;
  ogImageAlt: string | null;
  jsonld: unknown;
};

export const ROUTES = (data as { routes: Route[] }).routes;
export const NOT_FOUND_META = (data as { notFound: { title: string; description: string } }).notFound;
const BY_PATH = new Map(ROUTES.map((r) => [r.path, r]));

export function pathFromSlug(slug: string[] | undefined): string {
  return slug && slug.length ? `/${slug.map((s) => decodeURIComponent(s)).join('/')}/` : '/';
}
export function findRoute(path: string): Route | undefined {
  return BY_PATH.get(path);
}
export function slugFromPath(path: string): string[] {
  return path.split('/').filter(Boolean);
}
export function ogImageUrl(path: string): string {
  return `/og/?p=${encodeURIComponent(path)}`;
}
