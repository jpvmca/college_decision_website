import Link from 'next/link';
import '../../app/tools.css';
import JsonLd from '../JsonLd';
import { toolEngine } from '../../lib/tools/registry';
import { toolJsonLd } from '../../lib/tools/seo';
import type { ToolData } from '../../lib/tools/api';
import { api } from '../../lib/api';
import { getTools } from '../../lib/tools/api';
import { tocFromHeadings } from '../../lib/tools/toc';
import ToolComingSoon from './ToolComingSoon';
import ToolImage, { toolImageSources } from './ToolImage';

/** Wraps every <table> of the stored HTML in a sideways-scrolling container (fixed markup around already sanitized HTML). */
function wrapTables(html: string) {
  return html
    .replace(/<table\b/gi, '<div class="tools-table-scroll" role="region" aria-label="Table" tabindex="0"><table')
    .replace(/<\/table>/gi, '</table></div>');
}

function paragraphs(text: string) {
  return text.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
}

/**
 * One tool page (public and preview). Everything is server-rendered except the tool UI, which is a lazily loaded client component.
 * Order: breadcrumb, H1, tool, intro, TOC, how it works, body, FAQs, related links, disclaimer. The H1 is the only <h1> on the page:
 * the stored body/how-it-works HTML cannot contain one (the backend sanitizer only allows h2-h4).
 */
export default async function ToolPage({ tool, preview = false }: { tool: ToolData; preview?: boolean }) {
  const Engine = toolEngine(tool.engineKey);
  const h1 = tool.content.h1?.trim() || tool.title;
  const toc = tool.content.tocHtml?.trim() ? null : tocFromHeadings(tool.content.howItWorks, tool.content.bodyHtml);
  const hasToc = Boolean(tool.content.tocHtml?.trim()) || Boolean(toc?.length);
  const publishedExams = !preview && tool.engineKey === 'college_predictor' && !tool.exam
    ? (await getTools()).data
      .filter((item) => item.parentId === tool.id && item.fullPath.startsWith(`${tool.fullPath}/`))
      .map((item) => ({ id: item.id, title: item.title, shortDescription: item.shortDescription, fullPath: item.fullPath, image: item.featureImage ? toolImageSources(item.featureImage) : null }))
    : undefined;
  const initialCombos = !preview && tool.engineKey === 'college_predictor' && tool.exam
    ? await loadPredictorCombos(tool.exam.slug)
    : undefined;

  return <main className="section tools-page"><div className="wrap">
    {/* One <script> per schema block (BreadcrumbList, WebApplication, FAQPage, extra), like the other pages. */}
    {preview ? null : toolJsonLd(tool).map((block, index) => <JsonLd key={index} data={block} />)}
    {preview ? <div className="tools-preview-banner" role="status"><strong>Preview, not published.</strong> This page is only visible with your private preview link and is hidden from search engines.</div> : null}

    <nav className="breadcrumb tools-breadcrumb" aria-label="Breadcrumb">
      <Link prefetch={false} href="/">Home</Link>
      {/* Flat children (no wrapper) so the site-wide mobile breadcrumb rules in modal-overrides.css apply. */}
      {tool.breadcrumb.map((crumb, index) => {
        const last = index === tool.breadcrumb.length - 1;
        return [
          <span key={`${crumb.path}-sep`} aria-hidden="true">›</span>,
          last ? <span key={crumb.path} aria-current="page">{crumb.name}</span> : <Link key={crumb.path} prefetch={false} href={crumb.path}>{crumb.name}</Link>
        ];
      })}
    </nav>

    <h1 className="tools-h1">{h1}</h1>

    {Engine ? <Engine config={tool.config} toolName={tool.name} exam={tool.exam} publishedExams={publishedExams} initialCombos={initialCombos} /> : <ToolComingSoon name={tool.name} />}

    {tool.seo.ogImage ? <figure className="tools-feature">
      <ToolImage value={tool.seo.ogImage} alt={h1} sizes="(min-width: 900px) 860px, 100vw" />
    </figure> : null}

    {tool.content.introText ? <div className="tools-intro">{paragraphs(tool.content.introText).map((part, index) => <p key={index}>{part}</p>)}</div> : null}

    {hasToc ? <nav className="tools-toc" aria-label="Table of contents">
      <p className="tools-toc-title">On this page</p>
      {tool.content.tocHtml?.trim()
        // Safe: tocHtml is sanitized by the backend (only ol/li/a#anchor) before it is stored.
        ? <div dangerouslySetInnerHTML={{ __html: tool.content.tocHtml }} />
        : <ol>{toc?.map((entry) => <li key={entry.id}><a href={`#${entry.id}`}>{entry.text}</a></li>)}</ol>}
    </nav> : null}

    {tool.content.howItWorks ? <section className="tools-html tools-how" aria-label="How it works">
      {/* Safe: how_it_works is sanitized by the backend (allow-list of tags, attributes and URL schemes) before it is stored. */}
      <div dangerouslySetInnerHTML={{ __html: wrapTables(tool.content.howItWorks) }} />
    </section> : null}

    {tool.content.bodyHtml ? <article className="tools-html tools-body">
      {/* Safe: body_html is sanitized by the backend (allow-list of tags, attributes and URL schemes) before it is stored. */}
      <div dangerouslySetInnerHTML={{ __html: wrapTables(tool.content.bodyHtml) }} />
    </article> : null}

    {tool.faqs.length ? <section className="tools-faq" aria-labelledby="tools-faq-title">
      <h2 id="tools-faq-title">Frequently asked questions</h2>
      {tool.faqs.map((faq) => <details key={faq.id} className="tools-faq-item">
        <summary><h3>{faq.question}</h3></summary>
        <div>{paragraphs(faq.answer).map((part, index) => <p key={index}>{part}</p>)}</div>
      </details>)}
    </section> : null}

    {tool.links.length ? <section className="tools-links" aria-labelledby="tools-links-title">
      <h2 id="tools-links-title">Related links</h2>
      <ul>
        {tool.links.map((link) => <li key={link.id}>{link.href.startsWith('/')
          ? <Link prefetch={false} href={link.href}>{link.anchorText}</Link>
          : <a href={link.href} target="_blank" rel="noopener noreferrer">{link.anchorText}</a>}</li>)}
      </ul>
    </section> : null}

    {tool.content.disclaimer ? <aside className="tools-disclaimer" aria-label="Disclaimer"><p>{tool.content.disclaimer}</p></aside> : null}
  </div></main>;
}

// Tool pages are ISR (revalidate 900). A no-store fetch here turns the page dynamic at request time, which
// Next rejects in production ("Page changed from static to dynamic at runtime") and the page returns 500.
const PREDICTOR_COMBOS_INIT = { next: { revalidate: 900, tags: ['cutoffs', 'tools'] } };

async function loadPredictorCombos(exam: string): Promise<Array<Record<string, unknown>>> {
  try {
    const [percentiles, closing] = await Promise.all([
      api<{ data?: unknown[] }>('/cutoffs/percentile-combos', PREDICTOR_COMBOS_INIT),
      api<{ data?: unknown[] }>('/cutoffs/closing-combos', PREDICTOR_COMBOS_INIT)
    ]);
    const matches = (value: unknown, kind: 'percentile' | 'rank') => Array.isArray(value)
      ? value.filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object' && (row as { exam_slug?: unknown }).exam_slug === exam)
        .map((row) => ({ ...row, kind }))
      : [];
    return [...matches(percentiles.data, 'percentile'), ...matches(closing.data, 'rank')];
  } catch {
    return [];
  }
}
