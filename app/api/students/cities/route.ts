import { NextRequest, NextResponse } from 'next/server';
import { backendUrl } from '../../../../lib/backend-proxy';

export async function GET(request: NextRequest) {
  const stateId = Number(request.nextUrl.searchParams.get('stateId'));
  if (!Number.isInteger(stateId) || stateId < 1) return NextResponse.json({ error: 'stateId is required' }, { status: 400 });
  // no-store: never let Next's data cache keep an empty city list after a brief backend miss.
  const response = await fetch(`${backendUrl()}/students/form-options/cities?stateId=${stateId}`, { cache: 'no-store' });
  const payload = await response.text();
  let empty = false;
  try {
    const parsed = JSON.parse(payload) as { data?: unknown[] };
    empty = Array.isArray(parsed.data) && parsed.data.length === 0;
  } catch {
    empty = true;
  }
  return new NextResponse(payload, {
    status: response.status,
    headers: {
      'content-type': 'application/json',
      'cache-control': response.ok && !empty
        ? 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400'
        : 'no-store'
    }
  });
}
