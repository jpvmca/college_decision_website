import type { Metadata } from 'next';
import { mediaUrl } from '../api';
import { breadcrumbJsonLd, faqJsonLd, siteBaseUrl, webApplicationJsonLd } from '../structured-data';
import { toolEngine } from './registry';
import type { ToolData } from './api';
import { ogDefaultImage } from '../og';

const abs = (path: string) => `${siteBaseUrl()}${path}`;

/** Absolute public URL of a tool page. */
export function toolUrl(tool: Pick<ToolData, 'fullPath'>) {
  return abs(tool.fullPath);
}

/** canonical_url when set (absolute, or a site path), otherwise the tool's own full URL. */
export function toolCanonical(tool: ToolData) {
  const custom = tool.seo.canonicalUrl?.trim();
  if (custom && /^https?:\/\//i.test(custom)) return custom;
  if (custom && custom.startsWith('/')) return abs(custom);
  return toolUrl(tool);
}

export function toolDescription(tool: ToolData) {
  return tool.seo.metaDescription || tool.shortDescription || undefined;
}

/** Metadata for a published tool (canonical and robots from the stored fields). */
export function toolMetadata(tool: ToolData): Metadata {
  const title = tool.seo.metaTitle || tool.title;
  const description = toolDescription(tool);
  const ogTitle = tool.seo.ogTitle || title;
  const ogDescription = tool.seo.ogDescription || description;
  const ogImage = tool.seo.ogImage ? mediaUrl(tool.seo.ogImage) : null;
  return {
    // `absolute` because the stored meta title is the full title (no site suffix is appended).
    title: { absolute: title },
    description,
    alternates: { canonical: toolCanonical(tool) },
    robots: { index: tool.seo.robotsIndex, follow: tool.seo.robotsFollow },
    openGraph: {
      type: 'website', title: ogTitle, description: ogDescription, url: toolCanonical(tool),
      images: [ogImage ? { url: ogImage } : ogDefaultImage()]
    },
    twitter: { card: 'summary_large_image', title: ogTitle, description: ogDescription, images: [ogImage || ogDefaultImage().url] }
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** extra_schema_json: one schema object or a list of them. Anything else is ignored. */
function extraSchemas(value: unknown): Array<Record<string, unknown>> {
  const list = Array.isArray(value) ? value : [value];
  return list.filter(isPlainObject).filter((item) => typeof item['@type'] === 'string' || Array.isArray(item['@graph']))
    .map((item) => ('@context' in item ? item : { '@context': 'https://schema.org', ...item }));
}

/** JSON-LD blocks for a tool page. WebApplication only when the tool is really there (its engine is built). */
export function toolJsonLd(tool: ToolData): object[] {
  const url = toolUrl(tool);
  const blocks: object[] = [
    breadcrumbJsonLd([{ name: 'Home', url: abs('/') }, ...tool.breadcrumb.map((crumb) => ({ name: crumb.name, url: abs(crumb.path) }))])
  ];
  if (toolEngine(tool.engineKey)) {
    blocks.push(webApplicationJsonLd({ name: tool.name, url, description: toolDescription(tool), dateModified: tool.updatedAt }));
  }
  const faq = faqJsonLd(tool.faqs);
  if (faq) blocks.push(faq);
  blocks.push(...extraSchemas(tool.seo.extraSchema));
  return blocks;
}
