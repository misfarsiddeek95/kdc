import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { findRoute } from '@/lib/routes';

export const revalidate = 86400;

/** Branded 1200x630 social image for any page: GET /og/?p=/tours/kayaking/ */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams.get('p') ?? '/';
  const route = findRoute(p) ?? findRoute('/')!;
  const title = route.title.replace(/\s*\|\s*(KDC|Kalpitiya Diving Center).*$/, '');
  const logo = await readFile(path.join(process.cwd(), 'public/images/kdc-logo-dark.png'));
  const logoSrc = `data:image/png;base64,${logo.toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#06003b', color: '#fff', padding: '64px 72px', position: 'relative' }}>
        {[[1010, 90, 26], [1080, 190, 16], [990, 260, 10], [1120, 330, 34], [960, 420, 14], [1060, 500, 20]].map(([x, y, r], i) => (
          <div key={i} style={{ position: 'absolute', left: x, top: y, width: r! * 2, height: r! * 2, borderRadius: 999, border: '3px solid rgba(116,231,255,.45)' }} />
        ))}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={262} height={120} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 860 }}>
          <div style={{ fontSize: 64, lineHeight: 1.1, fontWeight: 700 }}>{title}</div>
          <div style={{ fontSize: 28, color: '#74e7ff' }}>PADI 5 Star Dive Resort · Kalpitiya and Trincomalee, Sri Lanka</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'cache-control': 'public, max-age=86400, s-maxage=604800' } },
  );
}
