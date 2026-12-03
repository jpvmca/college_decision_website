import type { Metadata } from 'next';
import { mediaUrl } from './api';
import { staticImageUrl } from './image';
import { shortSeoTitle } from './seo-title';

/** Hand-written article from editorial_articles (backend GET /articles/{slug} returns type 'editorial'). */
export type EditorialArticleData = {
  type: 'editorial';
  id: number;
  slug: string;
  title: string;
  h1: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  excerpt: string | null;
  bodyHtml: string;
  featuredImage: string | null;
  featuredImageAlt: string | null;
  authorName: string | null;
  faqs: Array<{ question: string; answer: string }>;
  sources: Array<{ label: string; url: string }>;
  noindex: boolean;
  publishedAt: string | null;
  publicationUpdatedAt: string | null;
  updatedAt: string | null;
  links: Array<{ entityType: 'institute' | 'exam' | 'course'; name: string; slug: string | null; href: string | null; isPrimary: boolean }>;
  /** Live college lists, placed in bodyHtml with <p>[[college-list:{key}]]</p> (backend editorial-college-list.service.ts). */
  collegeLists?: EditorialCollegeListData[];
};

export type EditorialCollegeListData = { key: string; heading: string; lead: string | null; total: number; colleges: Array<Record<string, unknown>> };

/** Body HTML split at college-list markers: html chunks with the list key that follows each (null after the last). */
export const COLLEGE_LIST_MARKER = /<p>\s*\[\[college-list:([a-z0-9-]+)\]\]\s*<\/p>/gi;
export function splitEditorialBody(bodyHtml: string): Array<{ html: string; listKey: string | null }> {
  const parts: Array<{ html: string; listKey: string | null }> = [];
  let last = 0;
  for (const match of bodyHtml.matchAll(COLLEGE_LIST_MARKER)) {
    parts.push({ html: bodyHtml.slice(last, match.index), listKey: match[1].toLowerCase() });
    last = (match.index || 0) + match[0].length;
  }
  parts.push({ html: bodyHtml.slice(last), listKey: null });
  return parts;
}

export function isEditorialArticle(value: unknown): value is EditorialArticleData {
  return Boolean(value) && (value as { type?: unknown }).type === 'editorial';
}

export function editorialDescription(article: EditorialArticleData) {
  const plain = (article.metaDescription || article.excerpt || article.bodyHtml.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  return plain.length > 160 ? `${plain.slice(0, 157).trimEnd()}…` : plain;
}

export function editorialMetadata(article: EditorialArticleData, siteUrl: string): Metadata {
  const seoTitle = shortSeoTitle((article.metaTitle || article.title).replace(/\s*\|\s*College Decision\s*$/i, '').trim());
  const canonical = `${siteUrl}/articles/${article.slug}`;
  const description = editorialDescription(article);
  return {
    title: { absolute: seoTitle },
    description,
    alternates: { canonical },
    robots: article.noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: 'article',
      title: seoTitle,
      description,
      url: canonical,
      publishedTime: article.publishedAt || undefined,
      modifiedTime: article.publicationUpdatedAt || article.updatedAt || undefined,
      images: [{ url: mediaUrl(article.featuredImage) || staticImageUrl('/og/default.png'), width: 1200, height: 630, alt: article.featuredImageAlt || article.title }]
    },
    twitter: { card: 'summary_large_image', title: seoTitle, description }
  };
}

const SECTION_LABEL: Record<EditorialArticleData['links'][number]['entityType'], { label: string; href: string }> = {
  institute: { label: 'Colleges', href: '/colleges' },
  exam: { label: 'Exams', href: '/exams' },
  course: { label: 'Courses', href: '/courses' }
};

/** Breadcrumb trail: Home › {Colleges|Exams|Courses} › {primary profile} › title, or Home › Articles › title when unlinked. */
export function editorialBreadcrumb(article: EditorialArticleData) {
  const primary = article.links.find((link) => link.isPrimary && link.href) || article.links.find((link) => link.href);
  const trail: Array<{ name: string; href?: string }> = [{ name: 'Home', href: '/' }];
  if (primary?.href) {
    trail.push({ name: SECTION_LABEL[primary.entityType].label, href: SECTION_LABEL[primary.entityType].href });
    trail.push({ name: primary.name, href: primary.href });
  } else {
    trail.push({ name: 'Articles', href: '/articles' });
  }
  trail.push({ name: article.h1 || article.title });
  return trail;
}

/** Editorial articles that show a table of contents (opt-in so other articles are unchanged). */
export const EDITORIAL_TOC_SLUGS = new Set(['government-law-colleges-in-mumbai', 'full-form-of-llb-degree', 'mba-full-form']);

export type EditorialTocItem = { id: string; label: string; children: Array<{ id: string; label: string }> };

const headingText = (inner: string) => inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const slugId = (text: string) => text.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'section';

/** Adds ids to bare <h2>/<h3> in sanitised HTML and collects them for the TOC (h3 nested under the previous h2). */
export function addHeadingIds(html: string, toc: EditorialTocItem[], used: Set<string>) {
  return html.replace(/<(h2|h3)>([\s\S]*?)<\/\1>/g, (whole, tag: string, inner: string) => {
    const label = headingText(inner);
    if (!label) return whole;
    let id = slugId(label);
    for (let n = 2; used.has(id); n++) id = `${slugId(label)}-${n}`;
    used.add(id);
    if (tag === 'h2') toc.push({ id, label, children: [] });
    else if (toc.length) toc[toc.length - 1].children.push({ id, label });
    else toc.push({ id, label, children: [] });
    return `<${tag} id="${id}">${inner}</${tag}>`;
  });
}
