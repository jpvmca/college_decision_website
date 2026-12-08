import type { Metadata } from 'next';
import { examFinderProps } from '../../../../../components/PercentileCollegesPage';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import ExamCutoffPage, { examCutoffDescription, examCutoffMetaTitle, isMultiYear } from '../../../../../components/ExamCutoffPage';
import { examYearOf, getExamCutoffSummary, getExamYearCutoffs, siteUrl } from '../../../../../lib/cutoffs';
import { ogDefaultImage } from '../../../../../lib/og';

export const revalidate = 900;

// ISR: render each path on first visit, then serve cached HTML (time-based + on-demand revalidation).
export async function generateStaticParams() {
  return [];
}

/**
 * The URL year is the exam year (/exams/cat/cutoff/2025 = CAT 2025 data, used for 2026–28 admissions).
 * `year` in the result is the key the backend uses (admission year for CAT/NMAT, exam year for everything else).
 */
async function load(slug: string, yearParam: string) {
  if (!/^\d{4}$/.test(yearParam)) return null;
  const urlYear = Number(yearParam);
  const s = await getExamCutoffSummary(slug);
  const y = s?.years.find((v) => examYearOf(v) === urlYear);
  return s && y ? { s, year: y.year, urlYear } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string; year: string }> }): Promise<Metadata> {
  const { slug, year } = await params;
  const r = await load(slug, year);
  if (!r) return { title: 'Cutoff not found', robots: { index: false, follow: false } };
  const { absolute: title } = examCutoffMetaTitle(r.s, r.year);
  const description = examCutoffDescription(r.s, r.year);
  return { title: { absolute: title }, description, alternates: { canonical: `/exams/${slug}/cutoff/${r.urlYear}` }, robots: { index: true, follow: true }, openGraph: { type: 'website', title, description, url: `${siteUrl()}/exams/${slug}/cutoff/${r.urlYear}`, siteName: 'College Decision', images: [ogDefaultImage()] }, twitter: { card: 'summary_large_image', title, description, images: [ogDefaultImage().url] } };
}

export default async function Page({ params }: { params: Promise<{ slug: string; year: string }> }) {
  const { slug, year } = await params;
  const r = await load(slug, year);
  // Single-year exams live only at /exams/{slug}/cutoff (canonical); any matching year URL redirects there.
  if (r && !isMultiYear(r.s)) permanentRedirect(`/exams/${slug}/cutoff`);
  if (!r) {
    // Old admission-year URLs (e.g. /exams/cat/cutoff/2026 for CAT 2025 data) redirect (307) to the exam-year URL. Only reached when no exam
    // year matches, so the target is always a different URL that resolves directly (no self-redirects or loops).
    const s = /^\d{4}$/.test(year) ? await getExamCutoffSummary(slug) : null;
    const target = s?.years.find((y) => y.year === Number(year) && examYearOf(y) !== Number(year));
    // Temporary (307), not 308: a year without data today (e.g. CAT 2026 before results) may get its own page later, and a
    // permanent redirect would be cached by browsers and block it.
    if (target) redirect(s && !isMultiYear(s) ? `/exams/${slug}/cutoff` : `/exams/${slug}/cutoff/${examYearOf(target)}`);
    notFound();
  }
  const data = await getExamYearCutoffs(slug, r.year, 100);
  if (!data?.data.length) notFound();
  const peerYears = r.s.years.filter((y) => y.year !== r.year);
  // Compact year-on-year table: only fetch extra years when the current table is small enough to stay useful.
  const compareBlocks = r.s.years.length > 1 && (data.pagination.total <= 20)
    ? [{ year: r.year, data }, ...(await Promise.all(peerYears.map(async (y) => ({ year: y.year, data: await getExamYearCutoffs(slug, y.year, 20) }))))]
    : undefined;
  return <ExamCutoffPage summary={r.s} blocks={[{ year: r.year, data }]} activeYear={r.year} finder={await examFinderProps(slug)} compareBlocks={compareBlocks} />;
}
