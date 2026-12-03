import Link from 'next/link';
import { Fragment } from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import LastUpdatedByline from '../LastUpdatedByline';
import AdSlot from '../ads/AdSlot';
import { imageSrcSet, imageUrl as sizedImageUrl } from '../../lib/api';
import { readableHtml } from '../../lib/readable-html';
import { getLinkResolver } from '../../lib/internal-link-index';
import { COURSE_LISTING_PATTERN } from '../../lib/listings';
import { jsonLdAuthor } from '../../lib/page-byline';
import { EDITORIAL_TOC_SLUGS, addHeadingIds, editorialBreadcrumb, editorialDescription, splitEditorialBody, type EditorialArticleData, type EditorialTocItem } from '../../lib/editorial-article';
import { getLinkableEntities } from '../../lib/linkable-entities';
import EditorialCollegeList from './EditorialCollegeList';
import ArticleLeadCourse from './ArticleLeadCourse';
import ArticleLeadCta from './ArticleLeadCta';

/** Course + state/city listing pages such as /mba-colleges-in-maharashtra (hand-written article links; the page itself 404s if it does not exist). */
const COURSE_LOCATION_LISTING_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*-colleges-in-[a-z0-9]+(?:-[a-z0-9]+)*$/;

const SCHEMA_TYPE = { institute: 'CollegeOrUniversity', exam: 'Thing', course: 'Course' } as const;
const LINK_LABEL = { institute: 'College', exam: 'Exam', course: 'Course' } as const;

/**
 * Hand-written article page. Body HTML is re-sanitised here with lib/readable-html.ts (allowed tags only, images from our
 * S3/CDN or same origin with real alt, external links nofollow + new tab, aggregator links unwrapped).
 */
export default async function EditorialArticle({ article, siteUrl }: { article: EditorialArticleData; siteUrl: string }) {
  const baseResolveLink = await getLinkResolver();
  // Hand-written articles may also link our compare tool and course listing pages (/llb-colleges), which the shared
  // entity resolver does not know about and would otherwise unwrap.
  const resolveLink = (href: string) => {
    const resolved = baseResolveLink(href);
    if (resolved !== null) return resolved;
    const path = href.trim().replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
    return path === '/compare-colleges-2026' || COURSE_LISTING_PATTERN.test(path.slice(1)) || COURSE_LOCATION_LISTING_PATTERN.test(path.slice(1)) ? path : null;
  };
  // Live college lists sit where the body has <p>[[college-list:{key}]]</p>; each HTML chunk is sanitised on its own.
  const collegeLists = new Map((article.collegeLists || []).filter((list) => list.colleges?.length).map((list) => [list.key, list]));
  const bodyParts = splitEditorialBody(article.bodyHtml).map((part) => ({ html: readableHtml(part.html, { resolveLink }), list: part.listKey ? collegeLists.get(part.listKey) || null : null }));
  // Optional table of contents (opt-in per slug): ids on body h2/h3, plus the live list headings and the FAQ, in page order.
  const toc: EditorialTocItem[] = [];
  if (EDITORIAL_TOC_SLUGS.has(article.slug)) {
    const used = new Set<string>(['faq']);
    for (const part of bodyParts) {
      part.html = addHeadingIds(part.html, toc, used);
      // A live list belongs to the body section it sits in, so it is listed under the preceding h2.
      if (part.list) {
        const entry = { id: `college-list-${part.list.key}`, label: part.list.heading };
        if (toc.length) toc[toc.length - 1].children.push(entry); else toc.push({ ...entry, children: [] });
      }
    }
    if (article.faqs.length) toc.push({ id: 'faq', label: 'Frequently asked questions', children: [] });
  }
  const bodyHtml = bodyParts.map((part) => part.html).join('');
  const linkableEntities = collegeLists.size ? await getLinkableEntities() : [];
  const trail = editorialBreadcrumb(article);
  const heading = article.h1 || article.title;
  const pageUrl = `${siteUrl}/articles/${article.slug}`;
  const linked = article.links.filter((link) => link.href);
  const absolute = (href: string) => `${siteUrl}${href}`;
  // Course the article is attached to (primary course link): pre-selected in the enquiry popup and used for the CTA.
  const leadCourse = linked.find((link) => link.entityType === 'course' && link.isPrimary) || linked.find((link) => link.entityType === 'course') || null;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: heading,
        description: editorialDescription(article),
        mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
        datePublished: article.publishedAt || undefined,
        dateModified: article.publicationUpdatedAt || article.updatedAt || article.publishedAt || undefined,
        author: jsonLdAuthor(article.authorName),
        image: article.featuredImage ? sizedImageUrl(article.featuredImage, 1200) : undefined,
        about: linked.filter((link) => link.isPrimary).map((link) => ({ '@type': SCHEMA_TYPE[link.entityType], name: link.name, url: absolute(link.href as string) })),
        mentions: linked.filter((link) => !link.isPrimary).map((link) => ({ '@type': SCHEMA_TYPE[link.entityType], name: link.name, url: absolute(link.href as string) }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, ...(item.href ? { item: item.href === '/' ? siteUrl : absolute(item.href) } : { item: pageUrl }) }))
      },
      ...(article.faqs.length ? [{
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        mainEntity: article.faqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } }))
      }] : [])
    ]
  };

  return <main className="section ls-page"><div className="wrap">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <nav className="breadcrumb ls-crumb" aria-label="Breadcrumb">{trail.map((item, index) => <Fragment key={`${item.name}-${index}`}>
      {index ? <span aria-hidden="true">›</span> : null}
      {item.href ? <Link prefetch={false} href={item.href}>{item.name}</Link> : <span aria-current="page">{item.name}</span>}
    </Fragment>)}</nav>
    {leadCourse?.slug ? <ArticleLeadCourse courseSlug={leadCourse.slug} /> : null}
    <AdSlot slotKey="article_top" />
    <article className="editorial-article">
      <header className="editorial-article-head">
        <h1>{heading}</h1>
        <LastUpdatedByline updatedAt={article.publicationUpdatedAt || article.updatedAt || article.publishedAt} authorName={article.authorName} className="editorial-byline" />
        {article.excerpt ? <p className="ls-hero-lead">{article.excerpt}</p> : null}
        {linked.length ? <p className="editorial-article-links"><strong>Related to:</strong> {linked.map((link, index) => <Fragment key={`${link.entityType}-${link.slug}`}>
          {index ? ', ' : ''}<Link prefetch={false} href={link.href as string}>{link.name}</Link> <span className="muted">({LINK_LABEL[link.entityType]})</span>
        </Fragment>)}</p> : null}
      </header>
      {article.featuredImage ? <img
        className="editorial-article-image"
        src={sizedImageUrl(article.featuredImage, 1200, { height: 675, quality: 78 })}
        srcSet={imageSrcSet(article.featuredImage, [480, 768, 1200], { aspect: 16 / 9, quality: 78 })}
        sizes="(max-width: 760px) calc(100vw - 40px), min(1080px, calc(100vw - 40px))"
        alt={article.featuredImageAlt || heading}
        width="1200" height="675" fetchPriority="high" loading="eager" decoding="async"
      /> : null}
      {toc.length > 2 ? <nav className="editorial-toc" aria-label="Table of contents">
        <details open>
          <summary>In this article</summary>
          <ol>{toc.map((item) => <li key={item.id}>
            <a href={`#${item.id}`}>{item.label}</a>
            {item.children.length ? <ul>{item.children.map((child) => <li key={child.id}><a href={`#${child.id}`}>{child.label}</a></li>)}</ul> : null}
          </li>)}</ol>
        </details>
      </nav> : null}
      {collegeLists.size
        ? bodyParts.map((part, index) => <Fragment key={`body-${index}`}>
          {part.html ? <section className="course-html-content editorial-article-body" dangerouslySetInnerHTML={{ __html: part.html }} /> : null}
          {part.list ? <EditorialCollegeList list={part.list} linkableEntities={linkableEntities} /> : null}
        </Fragment>)
        : bodyHtml ? <section className="course-html-content editorial-article-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} /> : null}
      {leadCourse?.slug ? <ArticleLeadCta courseName={leadCourse.name} /> : null}
      {article.faqs.length ? <section id="faq" className="cp-card editorial-article-faq">
        <h2>Frequently asked questions</h2>
        {article.faqs.map((faq) => <details key={faq.question}><summary><h3>{faq.question}</h3></summary><p>{faq.answer}</p></details>)}
      </section> : null}
      {article.sources.length ? <section className="editorial-article-sources">
        <h2>Sources</h2>
        <ul>{article.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener nofollow">{source.label}</a></li>)}</ul>
      </section> : null}
    </article>
    <AdSlot slotKey="article_end" />
    {linked.length ? <section className="related-guides" aria-labelledby="editorial-backlinks-heading">
      <div className="ls-head"><p className="ls-eyebrow"><FileText size={14} aria-hidden="true" /> Explore</p><h2 id="editorial-backlinks-heading">Related profiles</h2></div>
      <div className="related-guide-list">{linked.map((link) => <Link prefetch={false} className="related-guide" href={link.href as string} key={`back-${link.entityType}-${link.slug}`}><strong>{link.name}</strong><span>{LINK_LABEL[link.entityType]} profile <ArrowRight size={13} aria-hidden="true" /></span></Link>)}</div>
    </section> : null}
  </div></main>;
}
