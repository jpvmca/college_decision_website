import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Listing pages load further results client-side ("Load more") and filter tabs client-side, so these query
 * parameters never select a distinct page. Any request carrying them gets a 301 to the same path without them
 * (other parameters are kept). The target never carries a stripped parameter, so a redirect cannot loop.
 */
function strippedParams(pathname: string): string[] {
  if (pathname === '/exams') return ['page', 'course'];
  if (pathname === '/colleges' || pathname === '/courses') return ['page'];
  // Course, state and city college listings: /mba-colleges, /mba-colleges-in-maharashtra, /mba-colleges-in-pune-maharashtra.
  // Percentile/rank finder pages (/...-colleges-accepting-...) use their query string as a search form and are excluded.
  if (/^\/[a-z0-9-]+-colleges(-in-[a-z0-9-]+)?$/.test(pathname) && !pathname.includes('-colleges-accepting-')) return ['page'];
  // Article pages are ISR and never paginate by URL (more colleges load client-side).
  if (/^\/articles\/[^/]+$/.test(pathname)) return ['page'];
  return [];
}

/** Percentile/rank finder landing pages: /{course}-colleges-accepting-{level}-{exam}. */
const FINDER_PATH = /^\/[a-z0-9-]+-colleges-accepting-[a-z0-9-]+$/;
/** Internal dynamic route that renders a finder search (the ISR listing route never reads searchParams). */
const LISTING_QUERY_PREFIX = '/listing-query';

export function proxy(request: NextRequest) {
  // This application has no Server Actions. Reject malformed/bot action
  // requests before Next.js tries to resolve a client reference manifest.
  if (request.headers.has('next-action')) {
    return new NextResponse('Server Actions are not supported.', { status: 400 });
  }
  const { pathname, searchParams } = request.nextUrl;
  // Tool URLs are lowercase. Next's page cache treats upper- and lower-case paths as related entries, so a mixed-case
  // request is sent to the lowercase URL here (a real 301, before any page render or cache lookup).
  if (/^\/tools(\/|$)/i.test(pathname) && request.method === 'GET' && pathname !== pathname.toLowerCase()) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.toLowerCase();
    return NextResponse.redirect(url, 301);
  }
  // /articles keeps server pagination: only a valid ?page=N (N > 1) survives; everything else (type, budget, page=1, ...) goes.
  if (pathname === '/articles' && request.method === 'GET' && searchParams.size > 0) {
    const raw = searchParams.get('page');
    const n = raw && /^\d+$/.test(raw) ? Number(raw) : 1;
    const keep = n > 1 ? `?page=${n}` : '';
    if (request.nextUrl.search !== keep) {
      const url = request.nextUrl.clone();
      url.search = keep;
      return NextResponse.redirect(url, 301);
    }
    return NextResponse.next();
  }
  // The rewritten request comes back through the proxy with the internal path; let it through. A direct visit
  // only gets a noindex page whose canonical is the public URL, so it needs no special handling.
  if (pathname.startsWith(`${LISTING_QUERY_PREFIX}/`)) return NextResponse.next();
  // Finder search with a query string: render per request (noindex) without making the clean URL dynamic.
  if (FINDER_PATH.test(pathname) && searchParams.size > 0) {
    const url = request.nextUrl.clone();
    url.pathname = `${LISTING_QUERY_PREFIX}${pathname}`;
    return NextResponse.rewrite(url);
  }
  const strip = strippedParams(pathname).filter((name) => searchParams.has(name));
  if (strip.length && request.method === 'GET') {
    const url = request.nextUrl.clone();
    strip.forEach((name) => url.searchParams.delete(name));
    return NextResponse.redirect(url, 301);
  }
  return NextResponse.next();
}

export const config = {
  // Claim document uploads (/api/claims) and college panel uploads (/api/college-panel, e.g. 10 MB brochure PDFs)
  // skip the proxy: Next buffers proxied request bodies (10 MB cap); those routes pass uploads straight to the backend.
  matcher: '/((?!api/claims|api/college-panel).*)'
};
