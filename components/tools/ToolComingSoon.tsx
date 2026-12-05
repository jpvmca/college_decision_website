import Link from 'next/link';

/** Shown instead of the tool UI when a tool's engine is not built yet. The page content below it still renders. */
export default function ToolComingSoon({ name }: { name: string }) {
  return <section className="tools-soon" aria-label={`${name} status`}>
    <h2>This tool is coming soon</h2>
    <p>The interactive {name} is not available yet. The guide below is ready to read in the meantime.</p>
    <Link prefetch={false} className="button tools-btn" href="/tools">← Back to all tools</Link>
  </section>;
}
