import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function xml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

type PublicTool = { fullPath: string; updatedAt?: string | null; parentId?: number | null };

function lastmod(value?: string | null) {
  const time = value ? new Date(value) : null;
  return time && !Number.isNaN(time.getTime()) ? `<lastmod>${time.toISOString()}</lastmod>` : '';
}

// Lists /tools (only when at least one public tool exists) and every public tool path. GET /tools already returns only
// public tools (active, published, parent public), parents and children together, so no extra backend endpoint is needed.
// Preview URLs are never listed. On any error the urlset is empty (status 200), like exams.xml.
export async function GET() {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/+$/, '');
  const backend = process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1';
  try {
    const response = await fetch(`${backend}/tools`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Backend returned ${response.status}`);
    const payload = await response.json() as { data?: PublicTool[] };
    const tools = (payload.data || []).filter((tool) => typeof tool.fullPath === 'string' && tool.fullPath.startsWith('/tools/'));
    const newest = tools.map((tool) => (tool.updatedAt ? new Date(tool.updatedAt).getTime() : 0)).filter(Number.isFinite).reduce((max, time) => Math.max(max, time), 0);
    const hub = tools.length ? `<url><loc>${xml(`${base}/tools`)}</loc>${lastmod(newest ? new Date(newest).toISOString() : null)}<changefreq>weekly</changefreq><priority>0.8</priority></url>` : '';
    const body = `<?xml version="1.0" encoding="UTF-8"?>` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` + hub +
      tools.map((tool) => `<url><loc>${xml(`${base}${tool.fullPath}`)}</loc>${lastmod(tool.updatedAt)}<changefreq>monthly</changefreq><priority>0.7</priority></url>`).join('') +
      `</urlset>`;
    return new NextResponse(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' } });
  } catch {
    return new NextResponse(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`, {
      status: 200,
      headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=60' }
    });
  }
}
