import Link from 'next/link';
import type { AnchorHTMLAttributes, CSSProperties } from 'react';
import links from './gen/links.json';

const LINKS = links as Record<string, string>;

/**
 * Resolves design links ("Contact.dc.html#enquire") to site URLs and drops
 * anything that is not http(s), mailto, tel, a path or a fragment.
 */
export function resolveHref(href: unknown): string | undefined {
  if (typeof href !== 'string' || href === '') return undefined;
  const m = href.match(/^([A-Za-z0-9]+)\.dc\.html(\?[^#]*)?(#.*)?$/);
  if (m) return (LINKS[m[1]!] ?? '/') + (m[2] ?? '') + (m[3] ?? '');
  if (href.startsWith('#')) return href;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  if (/^(https?:|mailto:|tel:)/i.test(href)) return href;
  return undefined;
}

type AProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href?: unknown };

export function __A({ href, children, ...rest }: AProps) {
  const h = resolveHref(href);
  if (h && h.startsWith('/')) {
    return (
      <Link href={h} {...rest}>
        {children}
      </Link>
    );
  }
  const external = h && /^https?:/i.test(h);
  return (
    <a href={h} {...rest} rel={external ? (rest.rel ?? 'noopener') : rest.rel}>
      {children}
    </a>
  );
}

/** Text binding: the design renders null/undefined as nothing. */
export function __t(x: unknown): string | number | null {
  if (x === null || x === undefined || x === false || x === true) return null;
  if (typeof x === 'number') return x;
  return String(x);
}

/** Inline style string (with bindings already substituted) -> React style object. */
export function __sx(css: unknown): CSSProperties | undefined {
  if (typeof css !== 'string' || !css) return undefined;
  const out: Record<string, string> = {};
  for (const decl of css.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    const v = decl.slice(i + 1).trim();
    if (!k || /expression\(|url\(\s*['"]?\s*javascript:/i.test(v)) continue;
    out[k.startsWith('--') ? k : k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = v;
  }
  return out as CSSProperties;
}

export function __noop() {}
