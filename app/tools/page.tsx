import type { Metadata } from 'next';
import Link from 'next/link';
import '../tools.css';
import JsonLd from '../../components/JsonLd';
import ToolImage from '../../components/tools/ToolImage';
import { getTools, type ToolSummary } from '../../lib/tools/api';
import { breadcrumbJsonLd, collectionPageJsonLd, faqJsonLd, itemListJsonLd, siteBaseUrl } from '../../lib/structured-data';
import { ogDefaultImage } from '../../lib/og';

// Must be a literal: Next.js reads segment config statically. Keep equal to TOOLS_REVALIDATE_SECONDS (lib/tools/api.ts).
export const revalidate = 900;

const FALLBACK_TITLE = 'Free College & Exam Tools: Calculators, Predictors and Finders';
const FALLBACK_DESCRIPTION = 'Free tools for students: education loan EMI calculator, college predictors and more. Quick estimates with no sign-up, built for Indian admissions.';
const FALLBACK_H1 = 'Free tools for students';

const GROUPS: Array<{ type: string; label: string }> = [
  { type: 'calculator', label: 'Calculators' },
  { type: 'predictor', label: 'Predictors' },
  { type: 'finder', label: 'Finders' },
  { type: 'explorer', label: 'Explorers' },
  { type: 'tracker', label: 'Trackers' }
];

/** tools_hub_seo (served as `hub` by GET /tools). Accepts title/description or metaTitle/metaDescription. */
function hubSeo(hub: Record<string, unknown> | null) {
  const text = (...keys: string[]) => {
    for (const key of keys) {
      const value = hub?.[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
    return null;
  };
  return {
    title: text('title', 'metaTitle', 'meta_title') ?? FALLBACK_TITLE,
    description: text('description', 'metaDescription', 'meta_description') ?? FALLBACK_DESCRIPTION,
    h1: text('h1', 'heading') ?? FALLBACK_H1,
    intro: text('intro', 'introText', 'intro_text'),
    sections: hubSections(hub?.sections),
    faqs: hubFaqs(hub?.faqs)
  };
}

/** Plain-text content blocks from the setting: [{ heading, body }] (body paragraphs are separated by a blank line). Never HTML. */
function hubSections(value: unknown): Array<{ heading: string; paragraphs: string[] }> {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: { heading?: unknown; body?: unknown } | null) => {
    const heading = typeof item?.heading === 'string' ? item.heading.trim() : '';
    const body = typeof item?.body === 'string' ? item.body.trim() : '';
    return heading && body ? [{ heading, paragraphs: body.split(/\n{2,}/).map((part: string) => part.trim()).filter(Boolean) }] : [];
  });
}

function hubFaqs(value: unknown): Array<{ question: string; answer: string }> {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: { question?: unknown; answer?: unknown } | null) => {
    const question = typeof item?.question === 'string' ? item.question.trim() : '';
    const answer = typeof item?.answer === 'string' ? item.answer.trim() : '';
    return question && answer ? [{ question, answer }] : [];
  });
}

/** Top-level tools only (children appear on their parent's page), featured first inside each type; API order is kept otherwise. */
function groupTools(all: ToolSummary[]) {
  const top = all.filter((tool) => tool.parentId === null);
  const ordered = (items: ToolSummary[]) => [...items.filter((tool) => tool.isFeatured), ...items.filter((tool) => !tool.isFeatured)];
  const known = new Set(GROUPS.map((group) => group.type));
  const groups = GROUPS.map((group) => ({ ...group, items: ordered(top.filter((tool) => tool.toolType === group.type)) }));
  const other = ordered(top.filter((tool) => !known.has(tool.toolType)));
  if (other.length) groups.push({ type: 'other', label: 'More tools', items: other });
  return { top, groups: groups.filter((group) => group.items.length) };
}

export async function generateMetadata(): Promise<Metadata> {
  const { hub, data } = await getTools();
  const seo = hubSeo(hub);
  const hasTools = data.some((tool) => tool.parentId === null);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: `${siteBaseUrl()}/tools` },
    // An empty hub ("coming soon") must not be indexed.
    robots: hasTools ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: 'website', title: seo.title, description: seo.description, url: `${siteBaseUrl()}/tools`, images: [ogDefaultImage()] },
    twitter: { card: 'summary_large_image', title: seo.title, description: seo.description, images: [ogDefaultImage().url] }
  };
}

export default async function ToolsHub() {
  const { hub, data } = await getTools();
  const seo = hubSeo(hub);
  const { top, groups } = groupTools(data);
  const base = siteBaseUrl();
  const hubUrl = `${base}/tools`;
  const jsonLd = [
    collectionPageJsonLd({ name: seo.h1, url: hubUrl, description: seo.description, id: `${hubUrl}#collection`, itemListId: top.length ? `${hubUrl}#list` : undefined }),
    ...(top.length ? [itemListJsonLd(groups.flatMap((group) => group.items).map((tool) => ({ name: tool.title, url: `${base}${tool.fullPath}` })), `${hubUrl}#list`)] : []),
    breadcrumbJsonLd([{ name: 'Home', url: `${base}/` }, { name: 'Tools', url: hubUrl }]),
    ...(seo.faqs.length ? [faqJsonLd(seo.faqs, `${hubUrl}#faq`)] : [])
  ].filter((block): block is NonNullable<typeof block> => Boolean(block));

  return <main className="section tools-hub"><div className="wrap">
    {jsonLd.map((block, index) => <JsonLd key={index} data={block} />)}
    <nav className="breadcrumb tools-breadcrumb" aria-label="Breadcrumb">
      <Link prefetch={false} href="/">Home</Link>
      <span aria-hidden="true">›</span><span aria-current="page">Tools</span>
    </nav>
    <h1 className="tools-h1">{seo.h1}</h1>
    {seo.intro ? <p className="tools-hub-intro">{seo.intro}</p> : null}

    {groups.length ? groups.map((group) => <section key={group.type} className="tools-group" aria-labelledby={`tools-group-${group.type}`}>
      <h2 id={`tools-group-${group.type}`}>{group.label}</h2>
      <ul className="tools-cards">
        {group.items.map((tool) => <li key={tool.id} className="tools-card">
          {tool.featureImage ? <Link prefetch={false} href={tool.fullPath} className="tools-card-media" tabIndex={-1} aria-hidden="true">
            <ToolImage value={tool.featureImage} alt="" sizes="(min-width: 1100px) 360px, (min-width: 700px) 45vw, 100vw" />
          </Link> : null}
          {tool.isFeatured ? <span className="tools-badge">Featured</span> : null}
          <h3><Link prefetch={false} href={tool.fullPath}>{tool.title}</Link></h3>
          {tool.shortDescription ? <p>{tool.shortDescription}</p> : null}
          <Link prefetch={false} className="tools-card-link" href={tool.fullPath} aria-label={`Open ${tool.title}`}>Open tool →</Link>
        </li>)}
      </ul>
    </section>) : <section className="tools-empty" aria-labelledby="tools-empty-title">
      <h2 id="tools-empty-title">Tools are coming soon</h2>
      <p>We are building free calculators and predictors for students. Please check back shortly.</p>
      <Link prefetch={false} className="button tools-btn" href="/">Back to home</Link>
    </section>}

    {seo.sections.length ? <div className="tools-hub-content">
      {seo.sections.map((section, index) => <section key={index} aria-labelledby={`tools-hub-section-${index}`}>
        <h2 id={`tools-hub-section-${index}`}>{section.heading}</h2>
        {section.paragraphs.map((part, partIndex) => <p key={partIndex}>{part}</p>)}
      </section>)}
    </div> : null}

    {seo.faqs.length ? <section className="tools-faq" aria-labelledby="tools-hub-faq-title">
      <h2 id="tools-hub-faq-title">Frequently asked questions</h2>
      {seo.faqs.map((faq, index) => <details key={index} className="tools-faq-item">
        <summary><h3>{faq.question}</h3></summary>
        <div><p>{faq.answer}</p></div>
      </details>)}
    </section> : null}
  </div></main>;
}
