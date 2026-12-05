/**
 * Shared schema.org JSON-LD helpers. Every block is rendered server-side as its own
 * <script type="application/ld+json"> so crawlers and validators see it in the raw HTML.
 */

import { COMPANY_INFO } from './site-nav';

export const SITE_NAME = 'College Decision';
export const SITE_ALTERNATE_NAME = 'CollegeDecision.in';
export const SITE_EMAIL = 'mail@collegedecision.in';

export function siteBaseUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/+$/, '');
}

export function organizationId(siteUrl = siteBaseUrl()) {
  return `${siteUrl}/#organization`;
}

/** Site-wide Organization node (output once, from the root layout). */
export function organizationJsonLd(siteUrl = siteBaseUrl()) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': organizationId(siteUrl),
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAME,
    url: siteUrl,
    logo: {
      '@type': 'ImageObject',
      url: `${siteUrl}/logo.svg`
    },
    email: SITE_EMAIL,
    ...(COMPANY_INFO.phoneE164 ? { telephone: COMPANY_INFO.phoneE164 } : {}),
    legalName: COMPANY_INFO.name,
    taxID: COMPANY_INFO.gstin,
    address: {
      '@type': 'PostalAddress',
      streetAddress: COMPANY_INFO.streetAddress,
      addressLocality: COMPANY_INFO.locality,
      addressRegion: COMPANY_INFO.region,
      postalCode: COMPANY_INFO.postalCode,
      addressCountry: COMPANY_INFO.country
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: SITE_EMAIL,
      ...(COMPANY_INFO.phoneE164 ? { telephone: COMPANY_INFO.phoneE164 } : {}),
      areaServed: 'IN',
      url: `${siteUrl}/contact`
    }
  };
}

export type BreadcrumbItem = { name: string; url: string };

/** Standalone BreadcrumbList with absolute URLs and positions starting at 1. */
export function breadcrumbJsonLd(items: BreadcrumbItem[], id?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    ...(id ? { '@id': id } : {}),
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  };
}

/** JSON for a <script type="application/ld+json"> body; escapes "<" so content can never close the tag. */
export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** FAQPage from question/answer pairs (plain text answers). Returns null when there is nothing to mark up. */
export function faqJsonLd(faqs: Array<{ question: string; answer: string }>, id?: string) {
  const items = faqs.filter((faq) => faq.question?.trim() && faq.answer?.trim());
  if (!items.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    ...(id ? { '@id': id } : {}),
    mainEntity: items.map((faq) => ({
      '@type': 'Question',
      name: faq.question.trim(),
      acceptedAnswer: { '@type': 'Answer', text: faq.answer.trim() }
    }))
  };
}

/** Free in-browser tool (calculator / predictor) as a schema.org WebApplication. */
export function webApplicationJsonLd(input: { name: string; url: string; description?: string | null; id?: string; dateModified?: string | null }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    ...(input.id ? { '@id': input.id } : {}),
    name: input.name,
    url: input.url,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any',
    ...(input.description ? { description: input.description } : {}),
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    inLanguage: 'en-IN',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }
  };
}

/** A hub / listing page: CollectionPage that points at its ItemList (by @id) when one is given. */
export function collectionPageJsonLd(input: { name: string; url: string; description?: string | null; id?: string; itemListId?: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    ...(input.id ? { '@id': input.id } : {}),
    name: input.name,
    url: input.url,
    ...(input.description ? { description: input.description } : {}),
    ...(input.itemListId ? { mainEntity: { '@id': input.itemListId } } : {})
  };
}

/** Ordered ItemList of links (positions start at 1). */
export function itemListJsonLd(items: Array<{ name: string; url: string }>, id?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    ...(id ? { '@id': id } : {}),
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, url: item.url }))
  };
}
