import { NextRequest, NextResponse } from 'next/server';

/** One batch request for the shared college listing cards used by predictor results. */
export async function GET(request: NextRequest) {
  const ids = (request.nextUrl.searchParams.get('instituteIds') || '').trim();
  if (!ids || !/^\d+(?:,\d+)*$/.test(ids) || ids.split(',').length > 50) {
    return NextResponse.json({ error: 'Invalid instituteIds' }, { status: 400 });
  }
  const backendUrl = process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1';
  const response = await fetch(`${backendUrl}/colleges/predictor-details?instituteIds=${ids}`, { cache: 'no-store' });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
  });
}
