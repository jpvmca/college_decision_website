import { NextRequest, NextResponse } from 'next/server';
import { backendUrl, visitorIpHeaders } from '../../../../../lib/backend-proxy';

/** Optional student mobile OTP (verify), proxied to the backend /students/otp/verify. Identity = the signed student token in the body. */
export async function POST(request: NextRequest) {
  const body = await request.text();
  if (body.length > 1000) return NextResponse.json({ error: 'Request too large' }, { status: 413 });
  const response = await fetch(`${backendUrl()}/students/otp/verify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...visitorIpHeaders(request) },
    body,
    cache: 'no-store'
  });
  const headers: Record<string, string> = { 'content-type': 'application/json', 'cache-control': 'no-store' };
  const retryAfter = response.headers.get('retry-after');
  if (retryAfter) headers['retry-after'] = retryAfter;
  return new NextResponse(await response.text(), { status: response.status, headers });
}
