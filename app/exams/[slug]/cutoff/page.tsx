import type { Metadata } from 'next';
import { examFinderProps } from '../../../../components/PercentileCollegesPage';
import { notFound } from 'next/navigation';
import ExamCutoffPage, { examCutoffDescription, examCutoffMetaTitle } from '../../../../components/ExamCutoffPage';
import { getExamCutoffSummary, getExamYearCutoffs, siteUrl } from '../../../../lib/cutoffs';
import { ogDefaultImage } from '../../../../lib/og';

export const revalidate = 900;

// ISR: render each path on first visit, then serve cached HTML (time-based + on-demand revalidation).
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = await getExamCutoffSummary(slug);
  if (!s?.years.length) return { title: 'Cutoff not found', robots: { index: false, follow: false } };
  const { absolute: title } = examCutoffMetaTitle(s);
  const description = examCutoffDescription(s);
  return { title: { absolute: title }, description, alternates: { canonical: `/exams/${slug}/cutoff` }, robots: { index: true, follow: true }, openGraph: { type: 'website', title, description, url: `${siteUrl()}/exams/${slug}/cutoff`, siteName: 'College Decision', images: [ogDefaultImage()] }, twitter: { card: 'summary_large_image', title, description, images: [ogDefaultImage().url] } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = await getExamCutoffSummary(slug);
  if (!s?.years.length) notFound();
  const blocks = await Promise.all(s.years.map(async (y, i) => ({ year: y.year, data: await getExamYearCutoffs(slug, y.year, i === 0 ? 50 : 10) })));
  if (!blocks.some((b) => b.data?.data.length)) notFound();
  return <ExamCutoffPage summary={s} blocks={blocks} finder={await examFinderProps(slug)} />;
}
