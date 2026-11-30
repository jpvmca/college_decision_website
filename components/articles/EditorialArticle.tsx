import Link from 'next/link';
import { Fragment } from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import LastUpdatedByline from '../LastUpdatedByline';
import AdSlot from '../ads/AdSlot';
import { imageSrcSet, imageUrl as sizedImageUrl } from '../../lib/api';
import { readableHtml } from '../../lib/readable-html';
import { getLinkResolver } from '../../lib/internal-link-index';
import { jsonLdAuthor } from '../../lib/page-byline';
import { editorialBreadcrumb, editorialDescription, type EditorialArticleData } from '../../lib/editorial-article';

const SCHEMA_TYPE = { institute: 'CollegeOrUniversity', exam: 'Thing', course: 'Course' } as const;
const LINK_LABEL = { institute: 'College', exam: 'Exam', course: 'Course' } as const;

/**
 * Hand-written article page. Body HTML is re-sanitised here with lib/readable-html.ts (allowed tags only, images from our
 * S3/CDN or same origin with real alt, external links nofollow + new tab, aggregator links unwrapped).
 */
export default async function EditorialArticle({ article, siteUrl }: { article: EditorialArticleData; siteUrl: string }) {
  const resolveLink = await getLinkResolver();
  const bodyHtml = readableHtml(article.bodyHtml, { resolveLink });
  const trail = editorialBreadcrumb(article);
  const heading = article.h1 || article.title;
  const pageUrl = `${siteUrl}/articles/${article.slug}`;
  const linked = article.links.filter((link) => link.href);
  const absolute = (href: string) => `${siteUrl}${href}`;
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
    <AdSlot slotKey="article_top" />
    <article className="editorial-article">
      <header className="editorial-article-head">
        <span className="ls-kicker"><FileText size={15} aria-hidden="true" /> Article</span>
        <h1>{heading}</h1>
        <LastUpdatedByline updatedAt={article.publicationUpdatedAt || article.updatedAt || article.publishedAt} authorName={article.authorName} />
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
      {bodyHtml ? <section className="course-html-content editorial-article-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} /> : null}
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
