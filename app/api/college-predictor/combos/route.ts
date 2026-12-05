import { NextRequest, NextResponse } from 'next/server';

/** Client proxy for the published cutoff combinations used by the college predictor. */
export async function GET(request: NextRequest) {
  const exam = (request.nextUrl.searchParams.get('exam') || '').trim().toLowerCase();
  if (!exam || !/^[a-z0-9-]+$/.test(exam)) return NextResponse.json({ error: 'Invalid exam' }, { status: 400 });

  const backendUrl = process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1';
  const [percentiles, closing] = await Promise.all([
    fetch(`${backendUrl}/cutoffs/percentile-combos`, { cache: 'no-store' }),
    fetch(`${backendUrl}/cutoffs/closing-combos`, { cache: 'no-store' })
  ]);
  if (!percentiles.ok || !closing.ok) {
    return NextResponse.json({ error: 'Could not load predictor coverage' }, { status: 502 });
  }

  const percentileBody = await percentiles.json() as { data?: unknown[] };
  const closingBody = await closing.json() as { data?: unknown[] };
  const matches = (value: unknown) => Array.isArray(value)
    ? value.filter((row) => row && typeof row === 'object' && (row as { exam_slug?: string }).exam_slug === exam)
    : [];
  return NextResponse.json({ percentile: matches(percentileBody.data), closing: matches(closingBody.data) }, {
    headers: { 'cache-control': 'no-store' }
  });
}
