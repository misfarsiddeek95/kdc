import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { rehome } from '@/lib/site';

export const revalidate = 86400;

/** llms.txt for answer engines, maintained alongside the design in design/llms.txt. */
export async function GET() {
  const text = await readFile(path.join(process.cwd(), 'design', 'llms.txt'), 'utf8');
  return new Response(rehome(text), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=86400' } });
}
