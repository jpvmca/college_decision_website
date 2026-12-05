import type { Metadata } from 'next';
import Link from 'next/link';
import '../tools.css';

// Shown (with HTTP 404) when a preview link has no token, an invalid or expired token, or its tool no longer exists.
export const metadata: Metadata = {
  title: { absolute: 'Preview not available' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } }
};

export default function ToolPreviewNotFound() {
  return <main className="section tools-page"><div className="wrap">
    <div className="tools-empty" role="alert">
      <h1>Preview not available</h1>
      <p>This preview link is missing, invalid or has expired, or the tool no longer exists. Open the preview again from the admin panel to get a fresh link.</p>
      <Link prefetch={false} className="button tools-btn" href="/tools">Go to tools</Link>
    </div>
  </div></main>;
}
