import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, FileText } from 'lucide-react';
import HeroPhoto from '../../../components/HeroPhoto';
import { api, isNotFoundError, imageSrcSet, imageUrl as sizedImageUrl, mediaUrl } from '../../../lib/api';
import { getLinkableEntities } from '../../../lib/linkable-entities';
import AutoLinkedText from '../../../components/AutoLinkedText';
import ArticleCollegeList from '../../../components/ArticleCollegeList';
import AdSlot from '../../../components/ads/AdSlot';
import { getAdSlot } from '../../../lib/ads';
import CollegeComparisonArticle from '../../../components/articles/CollegeComparisonArticle';
import ComparisonGuide from '../../../components/ComparisonGuide';
import { staticImageUrl } from '../../../lib/image';
import LastUpdatedByline from '../../../components/LastUpdatedByline';
import { jsonLdAuthor } from '../../../lib/page-byline';
import ArticleGuide from '../../../components/ArticleGuide';
import { getArticleContent } from '../../../lib/article-content';
import { articleHeadings, articleTokens, defaultArticleIntro, defaultListLead, fillTokens, type ArticleGuideSummary, type ArticleSeoInput } from '../../../lib/article-seo';
import { shortSeoTitle } from '../../../lib/seo-title';
import EditorialArticle from '../../../components/articles/EditorialArticle';
import { editorialMetadata, isEditorialArticle } from '../../../lib/editorial-article';
import MobileClamp from '../../../components/MobileClamp';

export const revalidate = 900;

// ISR: each article renders on first visit, then is served from cache (time-based + on-demand revalidation).
// ?page= on an article URL is 301'd to the clean URL in proxy.ts, so the page never reads searchParams.
export async function generateStaticParams() {
  return [];
}

type GeneratedArticle = {
  type: string;
  slug: string;
  title: string;
  publishedAt?: string | null;
  publicationUpdatedAt?: string | null;
  authorName?: string | null;
  imageUrl?: string | null;
  course: { name: string; slug: string };
  exam?: { id: number; name: string; slug: string; applyUrl?: string | null };
  state?: { name: string; slug: string };
  locationType?: 'india' | 'state' | 'city';
  location?: { name: string; slug: string };
  budgetLakh: number | null;
  packageThresholdLakh?: number | null;
  thresholdFallback?: boolean;
  thresholdQualifyingCount?: number;
  candidateCount: number;
  h1?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  decisionScore?: { collegeA: number; collegeB: number };
  collegeA?: Record<string, unknown>;
  collegeB?: Record<string, unknown>;
  pagination: { page: number; perPage: number; total: number; totalPages: number };
  /** Data summary for the article guide (page 1 only). */
  guideSummary?: ArticleGuideSummary | null;
  /** Course-wise minimum quotable fee (backend config/fee-floors.ts). */
  feeFloor?: number | null;
  candidates: Array<{
    institute_id: number;
    course_id: number;
    institute_program_id: number;
    institute_name: string;
    published_slug?: string | null;
    logo?: string | null;
    institute_type: string;
    city: string | null;
    state: string | null;
    programme_name: string;
    duration: string | null;
    eligibility: string | null;
    min_total_fee?: string;
    max_total_fee?: string;
    fee_record_count?: number;
    qualifying_programme_count?: number;
    average_year_fee?: number | string | null;
    average_package?: number | string | null;
    nirf_rank?: number | string | null;
    nirf_out_of?: number | string | null;
    nirf_year?: number | string | null;
    nirf_category?: string | null;
    nirf_band?: string | null;
    nirf_label?: string | null;
    admission_routes?: string | null;
    highest_package?: number | string | null;
    placement_year?: number | string | null;
  }>;
};

function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/+$/, '');
}

function getResponsiveImageSources(rawImageUrl: string, preserveAspectRatio = false) {
  const widths = [480, 768, 1200, 1600];
  const quality = preserveAspectRatio ? 89 : 78;
  const aspect = preserveAspectRatio ? undefined : 16 / 9;
  return {
    src: sizedImageUrl(rawImageUrl, 1200, { height: aspect ? Math.round(1200 / aspect) : undefined, quality }),
    srcSet: imageSrcSet(rawImageUrl, widths, { aspect, quality }),
    sizes: '(max-width: 760px) calc(100vw - 40px), min(1080px, calc(100vw - 40px))'
  };
}


async function getArticle(slug: string, page = 1): Promise<GeneratedArticle | null> {
  try {
    const response = await api<{ data: GeneratedArticle }>(`/articles/${slug}?page=${page}&perPage=20`, { next: { revalidate: 900, tags: ['articles', `article:${slug}`] } });
    return response.data;
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}

async function getPublishedArticleSlugs(): Promise<string[]> {
  try {
    const response = await api<{ data: Array<string | { slug: string }> }>('/articles/published-slugs?limit=45000');
    return response.data.map((item) => typeof item === 'string' ? item : item.slug).filter(Boolean);
  } catch {
    return [];
  }
}


function isGovAvgPackageArticle(type: string) {
  return type.includes('government-state-avg-package') || type.includes('gov-avg-package');
}

function isHighestPackageArticle(type: string) {
  return type.includes('highest-package-threshold');
}

function isAveragePackageExceedsFeesArticle(type: string) {
  return type.includes('average-package-exceeds-fees');
}

function isExamAdmissionArticle(type: string) {
  return type.includes('exam-admission');
}

function getSeoContext(article: GeneratedArticle) {
  const courseName = article.course.name;
  const cleanCourseName = courseName.replace(/\s*\/\s*/g, ' ').replace(/\s+-\s+/g, ' ').trim();
  if (article.type === 'college-comparison') {
    const collegeAName = (article.collegeA as { name?: string } | undefined)?.name || 'College A';
    const collegeBName = (article.collegeB as { name?: string } | undefined)?.name || 'College B';
    const compactAName = collegeAName.split(',')[0].trim();
    const compactBName = collegeBName.split(',')[0].trim();
    const comparisonCourse = /B\.? ?Tech|B\.?E\.?/i.test(cleanCourseName) ? 'B.Tech' : cleanCourseName;
    const primaryTopic = `${compactAName} vs ${compactBName} for ${comparisonCourse}`;
    return {
      primaryKeyword: primaryTopic,
      secondaryKeywords: [`${compactAName} vs ${compactBName} fees`, `${compactAName} vs ${compactBName} placements`, `${compactAName} vs ${compactBName} admission`, `${compactAName} vs ${compactBName} eligibility`, `${compactAName} vs ${compactBName} B.E. comparison`],
      intro: `Compare ${compactAName} and ${compactBName} for ${comparisonCourse} and B.E. branches, matched fees, eligibility, JEE Main admission, placements and campus location.`,
      metaDescription: `Compare ${compactAName} and ${compactBName} for ${comparisonCourse} and B.E. branches, matched fees, eligibility, JEE Main admission, placements and campus location.`,
      optionsHeading: `${primaryTopic}: quick comparison`
    };
  }
  if (isAveragePackageExceedsFeesArticle(article.type)) {
    const locationName = article.location?.name || 'India';
    return {
      primaryKeyword: `${cleanCourseName} colleges in ${locationName} where average package exceeds fees 2026`,
      secondaryKeywords: [`${cleanCourseName} fees and average package ${locationName}`, `${cleanCourseName} colleges ${locationName} placement value`, `${cleanCourseName} admission ${locationName}`],
      intro: `This guide compares ${cleanCourseName} colleges in ${locationName} where the recorded average placement package is higher than the recorded total programme fee. Treat this as a transparent database comparison, not a guaranteed salary or return.`,
      optionsHeading: `${cleanCourseName} colleges in ${locationName} with package above recorded fees`
    };
  }
  if (isHighestPackageArticle(article.type)) {
    const stateName = article.state?.name || 'the selected state';
    const threshold = article.packageThresholdLakh || 15;
    return {
      primaryKeyword: `${cleanCourseName} colleges in ${stateName} with ${threshold} lakh highest package`,
      secondaryKeywords: [`${cleanCourseName} placement ${stateName}`, `${cleanCourseName} colleges ${stateName} highest package`, `${cleanCourseName} admission ${stateName}`],
      intro: article.thresholdFallback
        ? `No ${cleanCourseName} college in ${stateName} in our records has a 2020-or-later non-executive highest package of ₹${threshold} lakh or more. This guide lists the highest recorded packages in the state instead. Use the figures as historical evidence, then verify the latest placement report, fees and admission requirements with each college.`
        : `This guide compares ${cleanCourseName} colleges in ${stateName} with recorded highest placement packages of at least ₹${threshold} lakh. Use the figures as historical evidence, then verify the latest placement report, fees and admission requirements with each college.`,
      optionsHeading: article.thresholdFallback
        ? `${cleanCourseName} colleges in ${stateName} by highest package`
        : `${cleanCourseName} colleges in ${stateName} with ₹${threshold} lakh highest package`
    };
  }
  if (isGovAvgPackageArticle(article.type)) {
    const stateName = article.state?.name || 'the selected state';
    return {
      primaryKeyword: `${cleanCourseName} government colleges in ${stateName} average package`,
      secondaryKeywords: [`${cleanCourseName} colleges ${stateName} placement`, `government ${cleanCourseName} colleges ${stateName} fees`, `${cleanCourseName} average salary ${stateName}`],
      intro: `This guide compares ${cleanCourseName} government colleges in ${stateName} by recorded average package. Use the placement figures as historical comparison points, then verify the latest fee, eligibility, admission and placement information with each institution.`,
      optionsHeading: `${cleanCourseName} government colleges to compare`
    };
  }
  if (isExamAdmissionArticle(article.type)) {
    const examName = article.exam?.name || 'the selected entrance exam';
    return {
      primaryKeyword: `MBA colleges accepting ${examName} 2026`,
      secondaryKeywords: [`${examName} MBA colleges`, `${examName} eligibility`, `${examName} MBA admission process`],
      intro: `This guide compares MBA programmes at colleges linked to ${examName}. Review the listed course eligibility and admission routes, then confirm the current exam notice, institution requirements, dates and application process before applying.`,
      optionsHeading: `MBA colleges accepting ${examName}`
    };
  }
  if (article.type.includes('admission')) {
    return {
      primaryKeyword: `${cleanCourseName} admission and eligibility`,
      secondaryKeywords: [`${cleanCourseName} eligibility criteria`, `${cleanCourseName} entrance exams in India`, `how to get admission in ${cleanCourseName}`],
      intro: `This ${cleanCourseName} admission and eligibility guide brings together programme duration, eligibility wording and listed admission routes. Requirements can vary by institution and academic year, so use the comparison to prepare questions for the current official notice.`,
      optionsHeading: `${cleanCourseName} eligibility and admission options`
    };
  }
  if (article.type.includes('fees') || article.type.includes('budget')) {
    const budgetText = article.budgetLakh ? ` under ₹${article.budgetLakh} lakh` : '';
    return {
      primaryKeyword: `top ${cleanCourseName} colleges in india with fees 2026`,
      secondaryKeywords: article.budgetLakh
        ? [`${cleanCourseName} course fees in India`, `${cleanCourseName} college fees comparison`, `best ${cleanCourseName} colleges under ${article.budgetLakh} lakh`]
        : [`${cleanCourseName} course fees 2026`, `${cleanCourseName} colleges with fees`, `${cleanCourseName} fee comparison`],
      intro: article.budgetLakh
        ? `This guide compares ${cleanCourseName} colleges in India${budgetText} using recorded fee data. Alongside the fee lead, review course duration, eligibility, location and admission context before treating any option as affordable.`
        : `This guide compares top ${cleanCourseName} colleges in India with fees in 2026 using recorded course-fee data. Review fee duration, eligibility and location, then confirm the current total cost and additional charges with each institution.`,
      optionsHeading: article.budgetLakh ? `${cleanCourseName} colleges under ₹${article.budgetLakh} lakh to compare` : `${cleanCourseName} fee options to compare`
    };
  }
  return {
    primaryKeyword: `${cleanCourseName} college guide`,
    secondaryKeywords: [`${cleanCourseName} fees`, `${cleanCourseName} eligibility`, `${cleanCourseName} admission`],
    intro: `Use this ${cleanCourseName} college guide to compare the available course, fee, eligibility and admission information before making a shortlist.`,
    optionsHeading: `${cleanCourseName} options to compare`
  };
}


const relatedGuides = [
  { slug: 'animation-ug-fees-in-india', title: 'Animation UG fees in India', description: 'Compare recorded fees, duration and eligibility.' },
  { slug: 'architecture-admission-eligibility', title: 'B.Arch admission and eligibility', description: 'Review duration, eligibility and listed admission routes.' },
  { slug: 'bams-government-colleges-in-haryana-by-average-package', title: 'B.A.M.S government colleges in Haryana by average package', description: 'Explore recorded placement package data.' },
  { slug: 'top-colleges-in-india-2026-animation-ug-under-1-lakh-fees', title: 'Top Animation UG colleges under ₹1 lakh fees', description: 'Find options matching the ₹1 lakh fee filter.' }
];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug, 1);
  if (!article) return { title: 'Article not found', robots: { index: false, follow: false } };
  if (isEditorialArticle(article)) return editorialMetadata(article, getSiteUrl());
  const seo = getSeoContext(article);
  const content = await getArticleContent(article.slug);
  const pageTitle = (content?.metaTitle || article.metaTitle || article.title).replace(/\s*\|\s*College Decision\s*$/i, '').trim();
  const seoTitle = shortSeoTitle(pageTitle);
  const canonical = `${getSiteUrl()}/articles/${article.slug}`;
  const description = content?.metaDescription || article.metaDescription
    || ('metaDescription' in seo ? seo.metaDescription : `${pageTitle}: ${seo.intro}`);
  return {
    title: { absolute: seoTitle },
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      type: 'article',
      title: seoTitle,
      description,
      url: canonical,
      images: [{ url: mediaUrl(article.imageUrl) || staticImageUrl('/og/default.png'), width: 1200, height: 630, alt: article.imageUrl ? pageTitle : 'College Decision' }]
    },
    twitter: { card: 'summary_large_image', title: seoTitle }
  };
}

export default async function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // Start every independent fetch together: on a cold ISR render (e.g. right after a deploy) they used to run one after another.
  // Each promise gets a no-op catch so an unused one (404 / comparison branch) never raises an unhandled rejection.
  const linkableEntitiesPromise = getLinkableEntities();
  const publishedSlugsPromise = getPublishedArticleSlugs();
  const articleAdFeedPromise = getAdSlot('article_feed');
  const articleContentPromise = getArticleContent(slug);
  for (const pending of [linkableEntitiesPromise, publishedSlugsPromise, articleAdFeedPromise, articleContentPromise]) pending.catch(() => undefined);
  const article = await getArticle(slug, 1);
  if (!article) notFound();
  if (isEditorialArticle(article)) return <EditorialArticle article={article} siteUrl={getSiteUrl()} />;
  if (article.type === 'college-comparison' && article.collegeA && article.collegeB) {
    if (article.slug !== slug) redirect(`/articles/${article.slug}`);
    const breadcrumbTitle = article.title.replace(/\s*\|\s*College Decision\s*$/, '');
    const linkableEntities = await linkableEntitiesPromise;
    const articleContent = await articleContentPromise;
    const collegeAName = String((article.collegeA as { name?: string } | undefined)?.name || 'College A');
    const collegeBName = String((article.collegeB as { name?: string } | undefined)?.name || 'College B');
    const guideTokens: Record<string, string> = {
      nameA: collegeAName,
      nameB: collegeBName,
      course: article.course.name,
      year: '2026',
      cityA: String((article.collegeA as { location?: { city?: string } } | undefined)?.location?.city || ''),
      cityB: String((article.collegeB as { location?: { city?: string } } | undefined)?.location?.city || '')
    };
    const introParagraphs = articleContent?.intro?.length
      ? articleContent.intro.map((paragraph) => paragraph.replace(/\{\{([a-zA-Z0-9]+)\}\}/g, (_, key: string) => guideTokens[key] ?? `{{${key}}}`))
      : ['Compare recorded fees, eligibility, admission routes and placements before you shortlist.'];
    const comparisonJsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Article', headline: article.h1 || article.title, mainEntityOfPage: `${getSiteUrl()}/articles/${article.slug}`, about: { '@type': 'Course', name: article.course.name }, datePublished: article.publishedAt || article.publicationUpdatedAt || undefined, dateModified: article.publicationUpdatedAt || article.publishedAt || undefined, author: jsonLdAuthor(article.authorName) },
        { '@type': 'ItemList', name: `${article.course.name} college comparison`, itemListElement: [article.collegeA, article.collegeB].map((college, index) => ({ '@type': 'ListItem', position: index + 1, name: String((college as { name?: string })?.name || 'College') })) },
        { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: getSiteUrl() }, { '@type': 'ListItem', position: 2, name: 'Articles', item: `${getSiteUrl()}/articles` }, { '@type': 'ListItem', position: 3, name: article.title, item: `${getSiteUrl()}/articles/${article.slug}` }] }
      ]
    };
    return <main className="section ls-page"><div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(comparisonJsonLd) }} />
      <nav className="breadcrumb ls-crumb" aria-label="Breadcrumb"><Link prefetch={false} href="/">Home</Link><span aria-hidden="true">›</span><Link prefetch={false} href="/articles">Articles</Link><span aria-hidden="true">›</span><span aria-current="page">{breadcrumbTitle}</span></nav>
      <section className="ls-hero is-article">
        <div className="ls-hero-inner">
          <div className="ls-hero-copy">
            <span className="ls-kicker"><BadgeCheck size={15} aria-hidden="true" /> College comparison</span>
            <h1>{article.h1 || article.title}</h1>
            <LastUpdatedByline updatedAt={article.publicationUpdatedAt || article.publishedAt} authorName={article.authorName} />
            <MobileClamp lines={4}>{introParagraphs.map((paragraph, index) => <p className={index === 0 ? 'ls-hero-lead' : 'ls-hero-lead ls-hero-lead-more'} key={paragraph}><AutoLinkedText text={paragraph} entities={linkableEntities} /></p>)}</MobileClamp>
            <div className="ls-hero-actions">
              <Link prefetch={false} className="button ls-btn-primary" href="/compare-colleges-2026">Compare colleges <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link prefetch={false} className="button ls-btn-ghost" href="/articles">More guides</Link>
            </div>
          </div>
          <div className="ls-hero-visual">
            {article.imageUrl ? (() => {
              const image = getResponsiveImageSources(article.imageUrl, true);
              return <img src={image.src} srcSet={image.srcSet} sizes={image.sizes} alt={article.h1 || article.title} width="1200" height="800" fetchPriority="high" loading="eager" decoding="async" />;
            })() : <HeroPhoto src="/college-comparison-hero.webp" alt="Students comparing college options" width={1024} height={768} />}
          </div>
        </div>
      </section>
      {articleContent ? <ComparisonGuide content={articleContent} tokens={guideTokens} /> : null}
      <CollegeComparisonArticle article={article as unknown as Parameters<typeof CollegeComparisonArticle>[0]['article']} linkableEntities={linkableEntities} content={articleContent} />
      <AdSlot slotKey="article_end" />
    </div></main>;
  }
  const [publishedArticleSlugs, linkableEntities, articleAdFeed] = await Promise.all([publishedSlugsPromise, linkableEntitiesPromise, articleAdFeedPromise]);
  const siteUrl = getSiteUrl();
  const seo = getSeoContext(article);
  const relatedVisible = relatedGuides
    .filter((guide) => guide.slug !== article.slug && publishedArticleSlugs.includes(guide.slug))
    .slice(0, 3);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: article.title,
        description: seo.intro,
        mainEntityOfPage: { '@type': 'WebPage', '@id': `${siteUrl}/articles/${article.slug}` },
        about: { '@type': 'Course', name: article.course.name, keywords: seo.secondaryKeywords },
        datePublished: article.publishedAt || article.publicationUpdatedAt || undefined,
        dateModified: article.publicationUpdatedAt || article.publishedAt || undefined,
        author: jsonLdAuthor(article.authorName),
        publisher: {
          '@type': 'Organization',
          name: 'College Decision',
          logo: { '@type': 'ImageObject', url: `${siteUrl}/logo.svg` }
        },
        image: mediaUrl(article.imageUrl) || `${siteUrl}/og/default.png`
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Articles', item: `${siteUrl}/articles` },
          { '@type': 'ListItem', position: 3, name: article.title, item: `${siteUrl}/articles/${article.slug}` }
        ]
      }
    ]
  };
  const articleContent = article.slug === slug ? await articleContentPromise : await getArticleContent(article.slug);
  const guideSummary = article.guideSummary || null;
  const seoInput: ArticleSeoInput = {
    type: article.type,
    course: article.course,
    exam: article.exam || null,
    state: article.state || null,
    location: article.location || null,
    budgetLakh: article.budgetLakh,
    packageThresholdLakh: article.packageThresholdLakh ?? null,
    thresholdFallback: article.thresholdFallback === true,
    thresholdQualifyingCount: article.thresholdQualifyingCount,
    candidateCount: article.candidateCount
  };
  const guideHeadings = articleHeadings(seoInput);
  const guideTokens = articleTokens(seoInput, guideSummary);
  const introParagraphs = articleContent?.intro?.length
    ? articleContent.intro.map((paragraph) => fillTokens(paragraph, guideTokens))
    : guideSummary ? defaultArticleIntro(seoInput, guideSummary) : [seo.intro];
  const listLead = articleContent?.listLead ? fillTokens(articleContent.listLead, guideTokens) : defaultListLead(seoInput, guideSummary);
  const summaryLabel = isAveragePackageExceedsFeesArticle(article.type) ? `Recorded average package exceeds recorded fees in ${article.location?.name || 'India'}` : isHighestPackageArticle(article.type) ? (article.thresholdFallback ? `No college in ${article.state?.name || 'the selected state'} crossed ₹${article.packageThresholdLakh || 15} lakh; list shows the highest recorded packages instead` : `Colleges in ${article.state?.name || 'selected state'} with at least ₹${article.packageThresholdLakh || 15} lakh highest package`) : isGovAvgPackageArticle(article.type) ? `Government colleges in ${article.state?.name || 'selected state'} ranked by average package` : isExamAdmissionArticle(article.type) ? `MBA colleges accepting ${article.exam?.name || 'the selected entrance exam'}` : article.budgetLakh ? `Budget guide: up to ₹${article.budgetLakh} lakh` : article.type.includes('admission') ? 'Course admission and eligibility guide' : 'Course fee guide';
  return <main className="section ls-page"><div className="wrap">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <nav className="breadcrumb ls-crumb" aria-label="Breadcrumb"><Link prefetch={false} href="/">Home</Link><span aria-hidden="true">›</span><Link prefetch={false} href="/articles">Articles</Link><span aria-hidden="true">›</span><span aria-current="page">{article.title}</span></nav>
    <AdSlot slotKey="article_top" />
    <section className="ls-hero is-article">
      <div className="ls-hero-inner">
        <div className="ls-hero-copy">
          <span className="ls-kicker"><FileText size={15} aria-hidden="true" /> Student decision guide</span>
          <h1>{article.title}</h1>
          <LastUpdatedByline updatedAt={article.publicationUpdatedAt || article.publishedAt} authorName={article.authorName} />
          <MobileClamp lines={4}>{introParagraphs.map((paragraph, index) => <p className={index === 0 ? 'ls-hero-lead' : 'ls-hero-lead ls-hero-lead-more'} key={paragraph}><AutoLinkedText text={paragraph} entities={linkableEntities} /></p>)}</MobileClamp>
          <div className="ls-hero-actions">
            <Link prefetch={false} className="button ls-btn-primary" href="/compare-colleges-2026">Compare colleges <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link prefetch={false} className="button ls-btn-ghost" href="/articles">All guides</Link>
          </div>
        </div>
        <div className="ls-hero-visual">
          {article.imageUrl ? (() => {
            const image = getResponsiveImageSources(article.imageUrl);
            return <img src={image.src} srcSet={image.srcSet} sizes={image.sizes} alt={article.title} width="1200" height="675" style={{ aspectRatio: '16 / 9', objectFit: 'cover' }} fetchPriority="high" loading="eager" decoding="async" />;
          })() : <HeroPhoto src="/articles-hero.webp" alt="Students comparing college decision guides" />}
        </div>
      </div>
    </section>
    <div className="notice"><strong>Before you apply:</strong> {isAveragePackageExceedsFeesArticle(article.type) || isHighestPackageArticle(article.type) || isGovAvgPackageArticle(article.type) ? 'placement packages are historical leads and can change by batch, role and recruiter mix. Confirm the latest official fee and placement report before deciding.' : isExamAdmissionArticle(article.type) ? `exam routes and college requirements can change. Confirm the current ${article.exam?.name || 'entrance exam'} notice and each institution's official admission process before applying.` : article.type.includes('admission') ? 'eligibility and admission routes can change by institution and academic year. Confirm the latest official notice before applying.' : 'treat these figures as fee leads, not final quotes. Confirm the academic year, currency, duration, hostel, mess, deposits and current admission rules with the institution.'}</div>
    {isExamAdmissionArticle(article.type) && article.exam?.applyUrl && <p className="article-backlink"><a href={article.exam.applyUrl} target="_blank" rel="noopener noreferrer">Open official {article.exam.name} information</a></p>}
    <ArticleGuide article={seoInput} summary={guideSummary} content={articleContent} />
    <AdSlot slotKey="article_middle" />
    <div className="ls-head"><p className="ls-eyebrow"><FileText size={14} aria-hidden="true" /> Your options</p><h2>{guideHeadings.list}</h2></div>
    {listLead ? <p className="article-list-lead">{listLead}</p> : null}
    <ArticleCollegeList
      slug={article.slug}
      articleType={article.type}
      initialCandidates={article.candidates}
      candidateCount={article.candidateCount}
      initialPage={article.pagination.page}
      totalPages={article.pagination.totalPages}
      summaryLabel={summaryLabel}
      linkableEntities={linkableEntities}
      excludeExamSlugs={isExamAdmissionArticle(article.type) && article.exam?.slug ? [article.exam.slug] : []}
      feeFloor={article.feeFloor || guideSummary?.feeFloor || undefined}
      adFeed={articleAdFeed}
    />
    <AdSlot slotKey="article_end" />
    {relatedVisible.length > 0 && <section className="related-guides" aria-labelledby="related-guides-heading">
      <div className="ls-head"><p className="ls-eyebrow"><FileText size={14} aria-hidden="true" /> Related</p><h2 id="related-guides-heading">Related Student Decision Guides</h2></div>
      <div className="related-guide-list">{relatedVisible.map((guide) => <Link prefetch={false} className="related-guide" href={`/articles/${guide.slug}`} key={guide.slug}><strong>{guide.title}</strong><span>{guide.description}</span></Link>)}</div>
    </section>}
  </div></main>;
}
