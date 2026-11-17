import { formSecret } from '@/lib/env';
import { issueFormToken } from '@/lib/security/signing';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ token: issueFormToken(formSecret()) }, { headers: { 'cache-control': 'no-store' } });
}
