import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolPage from '../../components/tools/ToolPage';
import { previewTool } from '../../lib/tools/api';

// Preview of an unpublished tool, opened from the admin with a short-lived signed token. Never cached, never indexed,
// no canonical, not in any sitemap (the token is only sent to the backend and is never printed into the page).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'Tool preview' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } }
};

const UNAVAILABLE = 'The preview is unavailable right now. Please try again in a moment.';

export default async function ToolPreviewRoute({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  const value = Array.isArray(token) ? token[0] : token;
  const result = value ? await previewTool(value) : null;
  if (result?.kind === 'ok') return <ToolPage tool={result.data} preview />;
  // Missing, invalid or expired token, or a tool that no longer exists: HTTP 404 (app/tools-preview/not-found.tsx, noindex).
  if (!result || result.kind !== 'unavailable') notFound();
  // Backend trouble is not "not found": plain message, no stack trace.
  return <main className="section tools-page"><div className="wrap">
    <div className="tools-empty" role="alert">
      <h1>Preview unavailable</h1>
      <p>{UNAVAILABLE}</p>
    </div>
  </div></main>;
}
