import { api, ApiError, isNotFoundError } from '../api';

/**
 * Tools (calculators / predictors) API client. Backend: GET /tools, /tools/resolve, /tools/preview.
 * ISR tags: 'tools' (hub + sitemap) and 'tool:<path with "/" replaced by "__">' (one page), matching the backend's
 * cache invalidation (tags cannot contain "/", and slugs never contain "_", so the mapping is unambiguous).
 */
export const TOOLS_REVALIDATE_SECONDS = 900;

export type ToolSummary = {
  id: number; parentId: number | null; name: string; title: string; shortDescription: string | null; toolType: string;
  fullPath: string; icon: string | null; isFeatured: boolean; updatedAt: string;
  /** The tool's feature image (its OG image); null when none is set. */
  featureImage: string | null;
};
export type ToolsList = { hub: Record<string, unknown> | null; data: ToolSummary[] };

export type ToolFaq = { id: number; question: string; answer: string };
export type ToolLinkItem = { id: number; linkType: string; anchorText: string; href: string };
export type ToolSeo = {
  metaTitle: string | null; metaDescription: string | null; focusKeyword: string | null; secondaryKeywords: string[]; canonicalUrl: string | null;
  robotsIndex: boolean; robotsFollow: boolean; ogTitle: string | null; ogDescription: string | null; ogImage: string | null; extraSchema: unknown;
};
export type ToolData = {
  id: number; parentId: number | null; slug: string; fullPath: string; name: string; title: string; shortDescription: string | null; toolType: string;
  engineKey: string | null; icon: string | null; exam: { id: number; slug: string; name: string } | null; config: Record<string, unknown> | null;
  publishedAt: string | null; updatedAt: string; seo: ToolSeo;
  content: { h1: string | null; introText: string | null; tocHtml: string | null; howItWorks: string | null; bodyHtml: string | null; disclaimer: string | null };
  faqs: ToolFaq[]; links: ToolLinkItem[]; breadcrumb: Array<{ name: string; path: string }>;
};
export type ToolResponse = { data: ToolData; preview?: boolean; noindex?: boolean };

export type ResolvedTool =
  | { kind: 'ok'; data: ToolData }
  | { kind: 'redirect'; to: string }
  | { kind: 'not_found' };

/** "college-predictor/cuet" -> "tool:college-predictor__cuet" */
export function toolTag(path: string) {
  return `tool:${path.replace(/^\/?tools\/?/, '').replace(/\//g, '__')}`;
}

/** Public tools. A backend failure throws (it must never look like "no tools"). */
export function getTools() {
  return api<ToolsList>('/tools', { next: { revalidate: TOOLS_REVALIDATE_SECONDS, tags: ['tools'] } });
}

const SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Slug segments are lowercase kebab-case and at most two deep; anything else is a real 404 without asking the backend. */
export function toolPathFromSegments(segments: string[]): string | null {
  if (!segments.length || segments.length > 2) return null;
  let decoded: string[];
  try { decoded = segments.map((segment) => decodeURIComponent(segment)); } catch { return null; }
  // Upper-case never reaches here (proxy.ts 301s it to lowercase); if it did, it is not a tool URL.
  return decoded.every((segment) => SEGMENT.test(segment)) ? decoded.join('/') : null;
}

/**
 * Resolves a public tool path. Only a backend 404 is "not found"; any other failure (5xx, network) throws so the page
 * is an error (and ISR keeps serving the last good copy) instead of a cached 404.
 */
export async function resolveTool(path: string): Promise<ResolvedTool> {
  try {
    const body = await api<{ data?: ToolData; redirect?: { to?: string; status?: number } }>(`/tools/resolve?path=${encodeURIComponent(path)}`, {
      next: { revalidate: TOOLS_REVALIDATE_SECONDS, tags: ['tools', toolTag(path)] }
    });
    if (body.redirect?.to) {
      // Only ever follow a redirect to another tool URL.
      return /^\/tools\/[a-z0-9/-]+$/.test(body.redirect.to) ? { kind: 'redirect', to: body.redirect.to } : { kind: 'not_found' };
    }
    return body.data ? { kind: 'ok', data: body.data } : { kind: 'not_found' };
  } catch (error) {
    if (isNotFoundError(error)) return { kind: 'not_found' };
    throw error;
  }
}

export type PreviewResult =
  | { kind: 'ok'; data: ToolData }
  | { kind: 'invalid' }
  | { kind: 'not_found' }
  | { kind: 'unavailable' };

/** Preview of any non-deleted tool, by signed admin token. Never cached. */
export async function previewTool(token: string): Promise<PreviewResult> {
  try {
    const body = await api<ToolResponse>(`/tools/preview?token=${encodeURIComponent(token)}`, { cache: 'no-store' });
    return body.data ? { kind: 'ok', data: body.data } : { kind: 'not_found' };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { kind: 'invalid' };
      if (error.status === 404) return { kind: 'not_found' };
    }
    return { kind: 'unavailable' };
  }
}
