import type { Metadata } from 'next';
import { getLinkedArticles } from '../../../lib/linked-articles';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, BadgeCheck, BookOpen, Building2, CalendarDays, ChevronDown, ClipboardList, GraduationCap, Lightbulb, Target, TriangleAlert } from 'lucide-react';
import { api, instituteLogoUrl, isNotFoundError, mediaUrl } from '../../../lib/api';
import { stripEmbeddedFaqs } from '../../../lib/strip-embedded-faqs';
import AdSlot from '../../../components/ads/AdSlot';
import { getAdSlot, splitBeforeNthH2 } from '../../../lib/ads';
import { autoLinkHtml } from '../../../lib/auto-link-entities';
import { getLinkableEntities } from '../../../lib/linkable-entities';
import AutoLinkedText from '../../../components/AutoLinkedText';
import { articleAnchorTitle, buildExamFaqs, buildExamSeo, examFeeRangeText, examFeeSentence, rankExamArticles, type ExamFeeDisplay } from '../../../lib/exam-seo';
import ExamLogo from '../../../components/ExamLogo';
import ExamCountdown from '../../../components/ExamCountdown';
import { EVENT_STATUS_BADGE, eventDateLabel, formatShortDate, type ExamEvent } from '../../../lib/examEvents';
import { ExamCutoffs, type ExamCutoffResponse } from '../../../components/Cutoffs';
import { findPublishedHref } from '../../../lib/linkable-entities';
import { splitLongParagraphs } from '../../../lib/readable-html';
import LastUpdatedByline from '../../../components/LastUpdatedByline';
import { jsonLdAuthor } from '../../../lib/page-byline';
import MobileClamp from '../../../components/MobileClamp';

type ExamProfile = {
  exam: {
    id: number;
    name: string;
    slug: string;
    fullName?: string | null;
    displayName?: string | null;
    logo?: string | null;
    applyUrl?: string | null;
    mode?: string | null;
    level?: string | null;
    conductedBy?: string | null;
    description?: string | null;
    longDescription?: string | null;
    eligibility?: string | null;
    pattern?: string | null;
    criteria?: string | null;
    applicationFees?: string | null;
    resultLink?: string | null;
    admitCard?: string | null;
    howToPrepare?: string | null;
    htmlContent?: string | null;
    course?: { id: number; name: string | null; slug: string | null; publishedSlug?: string | null } | null;
  };
  programmeCount?: number;
  instituteCount?: number;
  programmes: Array<{ programme_name: string; duration?: string | null; programme_count?: number | string | null }>;
  colleges: Array<{
    id: number;
    name: string;
    slug: string;
    published_slug?: string | null;
    institute_type?: string | null;
    logo?: string | null;
    city?: string | null;
    state?: string | null;
    programme_count?: number | string | null;
  }>;
  fees?: {
    min_total_fee?: number | string | null;
    max_total_fee?: number | string | null;
    min_year_fee?: number | string | null;
    max_year_fee?: number | string | null;
    average_year_fee?: number | string | null;
    programmes_with_fees?: number;
    display?: ExamFeeDisplay | null;
  } | null;
  articles: Array<{ slug: string; title: string; articleType?: string; imageUrl?: string | null; publishedAt?: string | null }>;
  schedules: Array<{
    id: number;
    cycle_year: number;
    application_start_date: string | null;
    application_end_date: string | null;
    exam_start_date: string | null;
    exam_end_date: string | null;
    result_date: string | null;
    admission_window: string | null;
    expected_month: string | null;
    date_status: string;
    source_url: string | null;
    source_verified_at: string | null;
    state: string;
    countdownEligible: boolean;
  }>;
  nextSchedule?: ExamProfile['schedules'][number] | null;
  events?: ExamEvent[];
  updatedAt?: string | null;
};

export const revalidate = 900;

// ISR: render each path on first visit, then serve cached HTML (time-based + on-demand revalidation).
export async function generateStaticParams() {
  return [];
}

async function getExamCutoffs(slug: string) {
  try {
    // Short revalidate + 'cutoffs' tag so newly added cutoff rows are not hidden behind a cached empty result.
    return await api<ExamCutoffResponse>(`/exams/${encodeURIComponent(slug)}/cutoffs?perPage=25`, {
      next: { revalidate: 900, tags: ['exams', `exam:${slug}`, 'cutoffs'] }
    });
  } catch {
    return null;
  }
}

async function getExam(slug: string) {
  try {
    const response = await api<{ data: ExamProfile }>(`/exams/${encodeURIComponent(slug)}`, {
      next: { revalidate: 900, tags: ['exams', `exam:${slug}`] }
    });
    return response.data;
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}

// exams.level is enum('ai','state'): 'ai' means all-India, so show it as "National level" rather than the raw code.
function levelLabel(level: string | null | undefined) {
  if (!level) return null;
  return level.trim().toLowerCase() === 'ai' ? 'National level' : level;
}

function money(value: number | string | null | undefined) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
    : 'Not listed';
}

function text(value: unknown, fallback = 'Not listed') {
  const clean = String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return clean || fallback;
}

function absoluteUrl(value: string, siteUrl: string) {
  try {
    return new URL(value, siteUrl).toString();
  } catch {
    return `${siteUrl}/exams-hero.webp`;
  }
}

function SectionHead({ icon: Icon, title, subtitle }: { icon: LucideIcon; title: string; subtitle?: string }) {
  return <div className="cp-section-head"><span className="cp-section-icon"><Icon size={20} strokeWidth={2} aria-hidden="true" /></span><div><h2>{title}</h2>{subtitle ? <p>{subtitle}</p> : null}</div></div>;
}

function examSeo(profile: ExamProfile) {
  const pack = buildExamSeo(profile as any);
  return { title: pack.title, description: pack.description, keywords: pack.keywords, h1: pack.h1, intro: pack.intro, label: pack.label, year: pack.year, intent: pack.intent, pack };
}

function profileFaqs(profile: ExamProfile, name: string) {
  const seo = buildExamSeo(profile as any);
  return buildExamFaqs(profile as any, seo, text, money);
}

function decisionNote(profile: ExamProfile, name: string) {
  const institutes = Number(profile.instituteCount || 0);
  const programmes = Number(profile.programmeCount || 0);
  if (institutes && programmes) {
    return `${name} is currently mapped to ${institutes.toLocaleString('en-IN')} colleges and ${programmes.toLocaleString('en-IN')} programmes. Use these links to shortlist, then verify the latest official exam and counselling rules.`;
  }
  const feeRange = examFeeRangeText(profile.fees);
  if (feeRange) {
    return `${name}-linked programmes show recorded fees of ${feeRange}. Confirm current fee schedules before applying.`;
  }
  return `Use ${name} eligibility, pattern and mapped college records as a shortlist starting point. Confirm current dates and admission rules before applying.`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getExam(slug);
  if (!profile) return { title: 'Exam not found', robots: { index: false, follow: false } };
  const name = profile.exam.name;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/+$/, '');
  const seo = examSeo(profile);
  const imageUrl = absoluteUrl(seo.pack.ogImage ? mediaUrl(seo.pack.ogImage) || '/exams-hero.webp' : profile.exam.logo ? mediaUrl(profile.exam.logo) || '/exams-hero.webp' : '/exams-hero.webp', siteUrl);
  return {
    title: seo.pack.absoluteTitle ? { absolute: seo.title } : seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical: `/exams/${slug}` },
    robots: { index: true, follow: true },
    openGraph: { type: 'website', title: seo.title, description: seo.description, url: `${siteUrl}/exams/${slug}`, siteName: 'College Decision', images: [{ url: imageUrl, width: 1200, height: 630, alt: `${name} exam` }] },
    twitter: { card: 'summary_large_image', title: seo.title, description: seo.description, images: [imageUrl] },
    other: { 'og:site_name': 'College Decision' }
  };
}

export default async function ExamProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [profile, examCutoffs, linkedArticles] = await Promise.all([getExam(slug), getExamCutoffs(slug), getLinkedArticles('exam', slug)]);
  if (!profile) notFound();

  const name = profile.exam.name;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/+$/, '');
  const pageUrl = `${siteUrl}/exams/${slug}`;
  const seo = examSeo(profile);
  const imageUrl = absoluteUrl(seo.pack.ogImage ? mediaUrl(seo.pack.ogImage) || '/exams-hero.webp' : profile.exam.logo ? mediaUrl(profile.exam.logo) || '/exams-hero.webp' : '/exams-hero.webp', siteUrl);
  const faqs = profileFaqs(profile, name);
  const linkableEntities = await getLinkableEntities();
  const schedule = profile.nextSchedule;
  // Important-dates table: only the latest cycle that has events (older exams without events render as before).
  const eventCycle = profile.events?.length ? Math.max(...profile.events.map((e) => e.cycleYear)) : null;
  const events = eventCycle ? (profile.events || []).filter((e) => e.cycleYear === eventCycle) : [];
  const eventSources = Array.from(new Set(events.map((e) => e.sourceUrl).filter((u): u is string => Boolean(u))));
  // Per-exam exclusions (exam-seo.ts autoLinkExcludeHrefs) stop short aliases linking to the wrong exam on this page.
  const autoLinkExclude = [`/exams/${slug}`, ...(seo.pack.autoLinkExcludeHrefs || [])];
  const guideHtml = autoLinkHtml(stripEmbeddedFaqs(profile.exam.htmlContent), linkableEntities, {
    excludeHrefs: autoLinkExclude
  }).replace(/(<img\b[^>]*\bsrc=")(\/uploads\/[^"]+)"/gi, (_, prefix: string, src: string) => `${prefix}${mediaUrl(src)}"`);
  const aboutText = text(profile.exam.longDescription || profile.exam.description, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'EducationalOccupationalCredential',
        '@id': `${pageUrl}#exam`,
        name,
        url: pageUrl,
        description: seo.description,
        recognizedBy: profile.exam.conductedBy ? { '@type': 'Organization', name: profile.exam.conductedBy } : undefined
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Exams', item: `${siteUrl}/exams` },
          { '@type': 'ListItem', position: 3, name, item: pageUrl }
        ]
      },
      {
        '@type': 'Article',
        '@id': `${pageUrl}#article`,
        headline: seo.title,
        description: seo.description,
        mainEntityOfPage: pageUrl,
        image: seo.pack.ogImage ? imageUrl : undefined,
        author: jsonLdAuthor(),
        publisher: { '@type': 'Organization', name: 'College Decision', url: siteUrl, logo: { '@type': 'ImageObject', url: absoluteUrl('/logo.svg', siteUrl) } },
        dateModified: profile.updatedAt || undefined
      },
      ...(faqs.length ? [{
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer }
        }))
      }] : [])
    ]
  };

  // exam_mid_2 sits before the guide's 3rd <h2>; split only when that slot can render.
  const guideSplit = guideHtml && (await getAdSlot('exam_mid_2')) ? splitBeforeNthH2(guideHtml, 3) : null;
  const currentYear = new Date().getFullYear();
  const metaBits = [profile.exam.course?.name, profile.exam.mode, levelLabel(profile.exam.level)].filter(Boolean);
  const courseHref = profile.exam.course?.publishedSlug ? `/courses/${profile.exam.course.publishedSlug}` : null;
  const safeCourseHref = courseHref && linkableEntities.some((entity) => entity.href === courseHref) ? courseHref : null;
  const predictorHref = ({ cat: '/tools/college-predictor/cat', clat: '/tools/college-predictor/clat', 'jee-main': '/tools/college-predictor/jee-main', 'cuet-ug': '/tools/college-predictor/cuet', neet: '/tools/college-predictor/neet' } as Record<string, string>)[slug] || null;
  return <main className="section college-profile-page cp-page"><div className="wrap">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <nav className="breadcrumb cp-breadcrumb" aria-label="Breadcrumb"><Link prefetch={false} href="/">Home</Link><span aria-hidden="true">›</span><Link prefetch={false} href="/exams">Exams</Link><span aria-hidden="true">›</span><span aria-current="page">{name}</span></nav>
    <AdSlot slotKey="exam_top" />
    <header className="cp-hero">
      <div className="cp-hero-top">
        {profile.exam.logo ? <div className="cp-hero-logo"><ExamLogo src={profile.exam.logo} examName={name} courseName={profile.exam.course?.name} size={88} /></div> : null}
        <div className="cp-hero-copy">
          <p className="cp-eyebrow">Exam profile · {currentYear}</p>
          <h1>{seo.h1}</h1>
          <LastUpdatedByline updatedAt={profile.updatedAt} />
          <div className="cp-hero-meta"><span><ClipboardList size={15} aria-hidden="true" /> {metaBits.join(' · ') || 'Entrance exam'} · India</span></div>
        </div>
      </div>
      <MobileClamp lines={4}><p className="cp-hero-lead"><AutoLinkedText text={seo.intro} entities={linkableEntities} options={{ excludeHrefs: autoLinkExclude }} /></p></MobileClamp>
      <div className="cp-hero-badges"><span className="cp-pill is-verified"><BadgeCheck size={15} aria-hidden="true" /> Evidence-backed profile</span></div>
      <div className="cp-hero-actions">
        {examCutoffs?.data.length ? <Link prefetch={false} className="button ls-btn-primary" href={`/exams/${slug}/cutoff`}><Target size={15} aria-hidden="true" /> {name} Cutoff</Link> : <Link prefetch={false} className="button ls-btn-primary" href="/compare-colleges-2026">Compare colleges <ArrowRight size={16} aria-hidden="true" /></Link>}
        {profile.exam.applyUrl ? <a className="button cp-btn-ghost" href={profile.exam.applyUrl} target="_blank" rel="noopener noreferrer">Official {name} information</a> : null}
        {predictorHref ? <Link prefetch={false} className="button cp-btn-ghost" href={predictorHref}>{name} College Predictor</Link> : null}
        {safeCourseHref && profile.exam.course?.name ? <Link prefetch={false} className="button cp-btn-ghost" href={safeCourseHref}>{profile.exam.course.name} course</Link> : null}
      </div>
    </header>
    <section className="cp-glance" aria-labelledby="exam-highlights-heading">
      <h2 id="exam-highlights-heading" className="cp-sr-only">Exam highlights</h2>
      <div className="cp-glance-grid">
        <div className="cp-glance-item"><span className="cp-glance-icon"><Building2 size={18} aria-hidden="true" /></span><strong>{profile.instituteCount || '—'}</strong><span>Mapped colleges</span></div>
        <div className="cp-glance-item"><span className="cp-glance-icon"><BookOpen size={18} aria-hidden="true" /></span><strong>{profile.programmeCount || '—'}</strong><span>Mapped programmes</span></div>
        <div className="cp-glance-item"><span className="cp-glance-icon"><GraduationCap size={18} aria-hidden="true" /></span><strong>{profile.fees?.programmes_with_fees || '—'}</strong><span>Programmes with fees</span></div>
        <div className="cp-glance-item"><span className="cp-glance-icon"><ClipboardList size={18} aria-hidden="true" /></span><strong>{safeCourseHref && profile.exam.course?.name ? <a href={safeCourseHref}>{profile.exam.course.name}</a> : (profile.exam.course?.name || '—')}</strong><span>Primary course</span></div>
      </div>
    </section>
    <section className="cp-insight">
      <span className="cp-insight-icon"><Lightbulb size={20} aria-hidden="true" /></span>
      <div><p className="cp-insight-title">Decision note</p><p>{decisionNote(profile, name)}</p></div>
    </section>

    {schedule && (schedule.exam_start_date || schedule.expected_month || schedule.application_start_date || schedule.result_date) && <section className="exam-schedule-card">
      <SectionHead icon={CalendarDays} title={events.length ? `Key ${name} dates` : `Important ${name} dates`} />
      <div className="exam-schedule-grid">
        {schedule.exam_start_date ? <div><strong>Exam date</strong><span>{formatShortDate(schedule.exam_start_date)}{schedule.exam_end_date && schedule.exam_end_date !== schedule.exam_start_date ? ` to ${formatShortDate(schedule.exam_end_date)}` : ''}</span>{schedule.countdownEligible ? <ExamCountdown date={schedule.exam_start_date} /> : null}</div> : schedule.expected_month ? <div><strong>Expected exam window</strong><span>{schedule.expected_month}</span></div> : null}
        {schedule.application_start_date && <div><strong>Registration starts</strong><span>{formatShortDate(schedule.application_start_date)}</span></div>}
        {schedule.application_end_date && <div><strong>Registration closes</strong><span>{formatShortDate(schedule.application_end_date)}</span></div>}
        {schedule.result_date && <div><strong>Result date</strong><span>{formatShortDate(schedule.result_date)}</span></div>}
        {schedule.admission_window && <div><strong>Admission window</strong><span>{schedule.admission_window}</span></div>}
      </div>
      {schedule.source_url && <p><a href={schedule.source_url} target="_blank" rel="noopener noreferrer">Verify the official {name} schedule</a></p>}
      {schedule.date_status === 'not_announced' && <p className="muted">The conducting body has not announced an exact date for this cycle.</p>}
    </section>}

    {events.length > 0 && <section className="exam-events" aria-labelledby="exam-events-heading">
      <h2 id="exam-events-heading">Important {name} {eventCycle} dates</h2>
      <div className="table-wrap"><table className="exam-events-table">
        <thead><tr><th scope="col">Event</th><th scope="col">Date</th></tr></thead>
        <tbody>{events.map((e) => <tr key={e.id}>
          <td>{e.eventName}{e.note ? <small className="muted" style={{ display: 'block' }}>{e.note}</small> : null}</td>
          <td>{eventDateLabel(e)}{EVENT_STATUS_BADGE[e.status] ? <> <span className={`status-badge status-${e.status}`}>{EVENT_STATUS_BADGE[e.status]}</span></> : null}</td>
        </tr>)}</tbody>
      </table></div>
      {eventSources.length > 0 && <p className="muted">Source{eventSources.length > 1 ? 's' : ''}: {eventSources.map((u, i) => <span key={u}>{i ? ', ' : ''}<a href={u} target="_blank" rel="noopener noreferrer">{(() => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } })()}{eventSources.length > 1 ? ` (${i + 1})` : ''}</a></span>)}. Dates can change; confirm on the official website.</p>}
    </section>}

    <AdSlot slotKey="exam_mid_1" />
    {guideHtml && guideSplit ? <>
      <section className="course-html-content" aria-label={`${name} exam guide`} dangerouslySetInnerHTML={{ __html: splitLongParagraphs(guideSplit[0]) }} />
      <AdSlot slotKey="exam_mid_2" />
      <section className="course-html-content" aria-label={`${name} exam guide (continued)`} dangerouslySetInnerHTML={{ __html: splitLongParagraphs(guideSplit[1]) }} />
    </> : guideHtml ? <section className="course-html-content" aria-label={`${name} exam guide`} dangerouslySetInnerHTML={{ __html: splitLongParagraphs(guideHtml) }} /> : null}

    {!guideHtml && aboutText && <section className="cp-card"><SectionHead icon={ClipboardList} title={`About ${name}`} /><p>{aboutText}</p></section>}
    {!guideHtml && !aboutText && <section className="cp-card"><SectionHead icon={ClipboardList} title={`About ${name}`} /><p>{name} is listed as an entrance exam route in India. Use the mapped college and programme evidence below as a research starting point and confirm the latest official notice before applying.</p></section>}

    {!guideHtml && (profile.exam.eligibility || profile.exam.pattern) && <section className="cp-card college-profile-columns">
      {profile.exam.eligibility && <div><h2>Eligibility</h2><p>{text(profile.exam.eligibility)}</p></div>}
      {profile.exam.pattern && <div><h2>Exam pattern</h2><p>{text(profile.exam.pattern)}</p></div>}
    </section>}

    {!guideHtml && (profile.exam.criteria || profile.exam.applicationFees || profile.exam.howToPrepare) && <section className="cp-card college-profile-columns">
      {profile.exam.criteria && <div><h2>Selection criteria</h2><p>{text(profile.exam.criteria)}</p></div>}
      {profile.exam.applicationFees && <div><h2>Application fees</h2><p>{text(profile.exam.applicationFees)}</p></div>}
      {profile.exam.howToPrepare && <div><h2>How to prepare</h2><p>{text(profile.exam.howToPrepare)}</p></div>}
    </section>}

    {!guideHtml && examFeeSentence(profile.fees) && <section className="cp-card"><SectionHead icon={GraduationCap} title={`Fees for programmes accepting ${name}`} />
      <p>{examFeeSentence(profile.fees)}</p>
      <p>Only active programmes at published colleges are counted. Confirm the academic year, category, hostel, mess and other charges with each institute.</p></section>}

    {!guideHtml && profile.programmes.length > 0 && <section className="cp-card"><SectionHead icon={BookOpen} title={`Programmes linked with ${name}`} /><div className="profile-chips">{profile.programmes.slice(0, 40).map((item) => <span key={`${item.programme_name}-${item.duration}`}>{text(item.programme_name)}</span>)}</div></section>}

    {(examCutoffs?.data.length || seo.intent === 'cutoff') ? <ExamCutoffs examLabel={seo.label} cutoffs={examCutoffs} collegeHref={(collegeSlug) => findPublishedHref(linkableEntities, 'college', collegeSlug) || `/colleges/${collegeSlug}`} /> : null}

    {profile.colleges.length > 0 && <section className="cp-card"><SectionHead icon={Building2} title={`Colleges accepting ${seo.label}: ${profile.colleges.length} listed`} subtitle={`Browse published college profiles mapped to ${seo.label}. Prefer institutes with fees and placement evidence when shortlisting.`} />{seo.pack.collegesNote && <p className="muted">{seo.pack.collegesNote.text}{seo.pack.collegesNote.href && seo.pack.collegesNote.linkText ? <> <Link prefetch={false} href={seo.pack.collegesNote.href}>{seo.pack.collegesNote.linkText}</Link>.</> : null}</p>}<div className="college-programme-grid">{profile.colleges.map((college) => {
      const href = college.published_slug ? `/colleges/${college.published_slug}` : null;
      const card = <>
        <div className="home-college-heading">
          {college.logo ? <img className="course-college-logo" src={instituteLogoUrl(college.logo)} alt={`${college.name} logo`} width="48" height="48" loading="lazy" /> : null}
          <div>
            <h3>{college.name}</h3>
            <p className="muted">{[college.city, college.state].filter(Boolean).join(', ') || 'India'} · {Number(college.programme_count || 0)} programmes</p>
          </div>
        </div>
      </>;
      return href ? <Link prefetch={false} className="card" href={href} key={college.id}>{card}</Link> : <article className="card" key={college.id}>{card}</article>;
    })}</div></section>}

    {profile.exam.course?.publishedSlug && <p className="article-backlink"><Link prefetch={false} href={`/courses/${profile.exam.course.publishedSlug}`}>{seo.label} for {profile.exam.course.name}: course fees, exams & careers</Link></p>}
    {(() => {
      const ranked = rankExamArticles(profile.articles.map((a) => ({ ...a, articleType: a.articleType })), profile.exam.slug);
      // Admin-linked articles first (article_links order), then the existing auto-matched guides, de-duplicated.
      const linkedSlugs = new Set(linkedArticles.map((article) => article.slug));
      const list = (ranked.length ? ranked : profile.articles).filter((article) => !linkedSlugs.has(article.slug));
      if (!list.length && !linkedArticles.length) return null;
      return <section className="cp-card"><SectionHead icon={BookOpen} title={`${seo.label} accepting-colleges & related guides`} /><div className="college-programme-grid">{linkedArticles.map((article) => <Link prefetch={false} className="card" href={`/articles/${article.slug}`} key={`linked-${article.slug}`}><h3>{article.title}</h3><p className="muted">{article.excerpt ? (article.excerpt.length > 140 ? `${article.excerpt.slice(0, 137).trimEnd()}…` : article.excerpt) : `Related article for ${seo.label}`}</p></Link>)}{list.map((article) => <Link prefetch={false} className="card" href={`/articles/${article.slug}`} key={article.slug}><h3>{articleAnchorTitle(article, seo.label)}</h3><p className="muted">{(article.articleType || 'exam').replace(/-/g, ' ')} guide for {seo.label}</p></Link>)}</div></section>;
    })()}
    <AdSlot slotKey="exam_end" />
    {faqs.length > 0 && <section className="cp-card"><SectionHead icon={ClipboardList} title="Frequently asked questions" /><div className="cp-faq">{faqs.map((faq) => <details className="cp-faq-item" key={faq.question}><summary><h3>{faq.question}</h3><ChevronDown size={18} aria-hidden="true" /></summary><p>{faq.answer}</p></details>)}</div></section>}
    <div className="cp-data-note"><TriangleAlert size={18} aria-hidden="true" /><p><strong>Data note:</strong> Exam rules, cutoffs, fees and college mappings can change by year and category. Verify the latest official information before applying.</p></div>
  </div></main>;
}
