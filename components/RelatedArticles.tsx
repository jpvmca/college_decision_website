import Link from 'next/link';
import { ArrowUpRight, FileText } from 'lucide-react';
import type { LinkedArticleCard } from '../lib/linked-articles';

/** "Articles" / related-articles card grid used on college, exam and course profiles. Renders nothing when empty. */
export default function RelatedArticles({ id, title, subtitle, articles }: { id?: string; title: string; subtitle?: string; articles: LinkedArticleCard[] }) {
  if (!articles.length) return null;
  const headingId = `${id || 'related-articles'}-heading`;
  return <section id={id} className="cp-card related-articles" aria-labelledby={headingId}>
    <div className="related-articles-head">
      <h2 id={headingId}><FileText size={18} aria-hidden="true" /> {title}</h2>
      {subtitle ? <p className="muted">{subtitle}</p> : null}
    </div>
    <div className="college-programme-grid">{articles.map((article) => <Link prefetch={false} className="card related-article-card" href={`/articles/${article.slug}`} key={article.slug}>
      <h3>{article.title}</h3>
      {article.excerpt ? <p className="muted">{article.excerpt.length > 160 ? `${article.excerpt.slice(0, 157).trimEnd()}…` : article.excerpt}</p> : null}
      <span className="related-article-more">Read article <ArrowUpRight size={14} aria-hidden="true" /></span>
    </Link>)}</div>
  </section>;
}
