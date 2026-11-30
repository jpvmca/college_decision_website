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
};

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
