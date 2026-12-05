import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ToolPage from '../../../components/tools/ToolPage';
import { resolveTool, toolPathFromSegments } from '../../../lib/tools/api';
import { toolMetadata } from '../../../lib/tools/seo';

// Same ISR pattern as app/exams/[slug]: pages are built on first request and refreshed every 15 minutes, or at once when the
// backend clears the 'tools' / 'tool:<path>' tags and the /tools paths (see lib/tools/api.ts).
// Must be a literal: Next.js reads segment config statically. Keep equal to TOOLS_REVALIDATE_SECONDS (lib/tools/api.ts).
export const revalidate = 900;

export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const path = toolPathFromSegments(slug);
  // Not-found and redirect pages are not indexable; a backend failure throws (it is an error page, never a cached 404).
  if (!path) return { title: 'Tool not found', robots: { index: false, follow: false } };
  const resolved = await resolveTool(path);
  if (resolved.kind !== 'ok') return { title: 'Tool not found', robots: { index: false, follow: false } };
  return toolMetadata(resolved.data);
}

export default async function ToolRoute({ params }: Props) {
  const { slug } = await params;
  const path = toolPathFromSegments(slug);
  if (!path) notFound();

  const resolved = await resolveTool(path);
  if (resolved.kind === 'not_found') notFound();
  // Old slug: the backend says where the tool lives now (only ever a tool URL that resolves).
  if (resolved.kind === 'redirect') permanentRedirect(resolved.to);

  return <ToolPage tool={resolved.data} />;
}
