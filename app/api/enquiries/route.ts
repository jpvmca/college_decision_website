import { NextRequest, NextResponse } from 'next/server';
import { backendUrl, visitorIpHeaders } from '../../../lib/backend-proxy';

export async function POST(request: NextRequest) {
  const body = await request.text();
  if (body.length > 20000) return NextResponse.json({ error: 'Request too large' }, { status: 413 });
  const response = await fetch(`${backendUrl()}/enquiries`, {
    method: 'POST',
    // Forward the visitor IP so reCAPTCHA / the lead log see the real client, not 127.0.0.1.
    headers: { 'content-type': 'application/json', ...visitorIpHeaders(request) },
    body,
    cache: 'no-store'
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
  });
}
