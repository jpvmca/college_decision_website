'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** True only for the private college panel: /college and /college/* (NOT /colleges/*). */
export function isCollegePanelPath(pathname: string | null | undefined) {
  return pathname === '/college' || Boolean(pathname?.startsWith('/college/'));
}

/**
 * Global left/right side-rail ads around the page content (root layout).
 * On the college panel the rails are not rendered at all (no ad unit mounts, so no AdSense request) and the content
 * takes the full width. Every other page renders exactly the same markup as before.
 */
export default function SiteRails({ left, right, children }: { left: ReactNode; right: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  if (isCollegePanelPath(pathname)) {
    return <div className="site-page-rails site-page-rails-off"><div className="site-page-content">{children}</div></div>;
  }
  return <div className="site-page-rails">
    <aside className="site-page-rail site-page-rail-left" aria-label="Advertisements">{left}</aside>
    <div className="site-page-content">{children}</div>
    <aside className="site-page-rail site-page-rail-right" aria-label="Advertisements">{right}</aside>
  </div>;
}
