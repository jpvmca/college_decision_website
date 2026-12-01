import { NextRequest, NextResponse } from 'next/server';
import { backendUrl, visitorIpHeaders } from '../../../../lib/backend-proxy';

/** Browser-side lead submit failures -> backend lead_submission_logs. Always 204; never blocks the visitor. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    if (body && body.length <= 4000) {
      await fetch(`${backendUrl()}/leads/client-log`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...visitorIpHeaders(request) },
        body,
        cache: 'no-store',
        signal: AbortSignal.timeout(3000)
      });
    }
  } catch { /* ignore */ }
  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}
