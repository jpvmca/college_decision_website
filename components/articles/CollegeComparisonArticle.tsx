import { formatProgrammeDuration } from '../../lib/duration';
import { formatRankText } from '../../lib/nirf-rank';
import Link from 'next/link';
import JsonLd from '../JsonLd';
import { faqJsonLd } from '../../lib/cutoffs';
import type { CSSProperties, ReactNode } from 'react';
import InstituteLogo from '../InstituteLogo';
import AutoLinkedText from '../AutoLinkedText';
import type { AutoLinkOptions, LinkableEntity } from '../../lib/auto-link-entities';
import type { ArticleContent } from '../../lib/article-content';
import { feeFloorForCourse, formatComparisonNirf, pickPlacement, pickProgrammeFee } from '../../lib/comparison-picks';

type College = {
  id: string;
  name: string;
  officialName: string;
  slug?: string | null;
  published_slug?: string | null;
  location: { city: string; state: string; addressLabel: string };
  instituteType: string;
  logo?: string | null;
  programmes?: Array<{ id: number; name: string; duration?: string | null; eligibility?: string | null; description?: string | null }>;
  fees?: Array<{ programme_id: number; programme_name: string; fees: number | string; fee_type?: string | null; fee_duration?: string | null }>;
  exams?: string[];
  placements?: Array<{ programme_id: number; programme_name?: string | null; year?: number | string | null; average_package?: number | string | null; highest_package?: number | string | null }>;
  rankings?: Array<{ ranking_body?: string | null; rank?: number | string | null; out_of?: number | string | null; year?: number | string | null; course_id?: number | string | null; course_name?: string | null }>;
  recruiters?: string[];
};

type ComparisonArticle = {
  h1: string;
  course: { name: string; slug?: string };
  collegeA: College;
  collegeB: College;
  decisionScore?: { collegeA: number; collegeB: number };
  feeFloor?: number | null;
};

const unavailable = '-';
const collegeName = (college: College) => college.name || 'College';
const money = (value: number | string | null | undefined) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? `₹${number.toLocaleString('en-IN')}` : unavailable;
};
const packageValue = (value: number | string | null | undefined) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? `₹${number.toLocaleString('en-IN', { maximumFractionDigits: 2 })} lakh` : unavailable;
};
const recordedFee = (college: College, feeFloor: number) => {
  const picked = pickProgrammeFee(college.fees, feeFloor);
  return picked ? money(picked.total) : unavailable;
};
const recordedPlacement = (college: College) => pickPlacement(college.placements, college.programmes);
const recordedRank = (college: College, courseSlug?: string | null) => {
  const nirf = formatComparisonNirf(college.rankings, courseSlug);
  if (nirf) return nirf;
  const fallback = college.rankings?.[0];
  return fallback ? `${fallback.ranking_body || unavailable}: ${fallback.rank || unavailable}` : unavailable;
};
const scorePercent = (value: number, total: number) => total > 0 ? (value / total) * 100 : 50;
const scoreDisplay = (value: number) => String(Math.round(value));

function collegeHref(college: College) {
  const slug = college.published_slug || null;
  return slug ? `/colleges/${slug}` : null;
}

/** Plain college name (never a link). */
function CollegeName({ college, className }: { college: College; className?: string }) {
  const label = collegeName(college);
  if (className) return <strong className={className}>{label}</strong>;
  return <>{label}</>;
}

/**
 * At most one Link per college href for the whole page.
 * Call sites pass `asLink` only at the chosen primary placement (View profile CTA).
 * Later / other mentions stay plain text even if asLink is set.
 */
function CollegeProfileLink({
  college,
  usedHrefs,
  className,
  children
}: {
  college: College;
  usedHrefs: Set<string>;
  className?: string;
  children: ReactNode;
}) {
  const href = collegeHref(college);
  if (href && !usedHrefs.has(href)) {
    usedHrefs.add(href);
    return <Link prefetch={false} className={className} href={href}>{children}</Link>;
  }
  return className ? <span className={className}>{children}</span> : <>{children}</>;
}

function LinkedProse({
  text,
  entities,
  options
}: {
  text: string;
  entities: LinkableEntity[];
  options?: AutoLinkOptions;
}) {
  if (!entities.length) return <>{text}</>;
  return <AutoLinkedText text={text} entities={entities} options={options} />;
}

function CollegeColumn({
  college,
  entities,
  autoLinkOptions,
  usedCollegeHrefs,
  allowProfileLink
}: {
  college: College;
  entities: LinkableEntity[];
  autoLinkOptions: AutoLinkOptions;
  usedCollegeHrefs: Set<string>;
  allowProfileLink: boolean;
}) {
  return <section className="comparison-column">
    <div className="institute-heading"><div><h3><CollegeName college={college} /></h3>
    <p className="muted">{college.instituteType || unavailable} · {[college.location?.city, college.location?.state].filter(Boolean).join(', ') || unavailable}</p></div><InstituteLogo src={college.logo} alt={`${collegeName(college)} logo`} /></div>
    {college.programmes?.length ? <><h4>Branches and programmes</h4><div className="detail-table-wrap"><table className="detail-table"><thead><tr><th>Programme / branch</th><th>Duration</th><th>Eligibility</th></tr></thead><tbody>{college.programmes.map((programme) => <tr key={programme.id}><th scope="row">{programme.name}</th><td>{formatProgrammeDuration(programme.duration, programme.name) || unavailable}</td><td>{programme.eligibility || unavailable}</td></tr>)}</tbody></table></div></> : null}
        {college.fees?.length ? <><h4>Fees</h4><div className="detail-table-wrap"><table className="detail-table"><thead><tr><th>Programme</th><th>Amount</th><th>Fee type</th><th>Duration</th></tr></thead><tbody>{college.fees.map((fee, index) => <tr key={`${fee.programme_id}-${index}`}><th scope="row">{fee.programme_name}</th><td><strong>{money(fee.fees)}</strong></td><td>{fee.fee_type || unavailable}</td><td>{fee.fee_duration || unavailable}</td></tr>)}</tbody></table></div></> : null}
        {college.exams?.length ? <><h4>Entrance exams</h4><p><LinkedProse text={college.exams.join(', ')} entities={entities} options={autoLinkOptions} /></p></> : null}
        {college.placements?.length ? <><h4>Placements</h4><div className="detail-table-wrap"><table className="detail-table"><thead><tr><th>Year</th><th>Average package</th><th>Highest package</th></tr></thead><tbody>{college.placements.map((placement, index) => <tr key={`${placement.year}-${index}`}><th scope="row">{placement.year || unavailable}</th><td>{packageValue(placement.average_package)}</td><td>{packageValue(placement.highest_package)}</td></tr>)}</tbody></table></div></> : null}
        {college.rankings?.length ? <><h4>Rankings</h4><div className="detail-table-wrap"><table className="detail-table"><thead><tr><th>Body / category</th><th>Rank</th><th>Year</th></tr></thead><tbody>{college.rankings.map((ranking, index) => <tr key={`${ranking.ranking_body}-${index}`}><th scope="row">{ranking.ranking_body || unavailable}{ranking.course_name ? ` · ${ranking.course_name}` : ''}</th><td>{ranking.rank ? formatRankText(ranking.ranking_body, ranking.rank, ranking.out_of, ranking.year) : unavailable}</td><td>{ranking.year || unavailable}</td></tr>)}</tbody></table></div></> : null}
        {college.recruiters?.length ? <><h4>Recruiters</h4><div className="recruiter-chips">{college.recruiters.slice(0, 20).map((recruiter) => <span key={recruiter}>{recruiter}</span>)}</div></> : null}
        {collegeHref(college) ? (
      <p>
        {allowProfileLink ? (
          <CollegeProfileLink college={college} usedHrefs={usedCollegeHrefs} className="view-button">
            View {collegeName(college)} profile
          </CollegeProfileLink>
        ) : (
          <span className="view-button">View {collegeName(college)} profile</span>
        )}
      </p>
    ) : null}
  </section>;
}

export default function CollegeComparisonArticle({
  article,
  linkableEntities = [],
  content
}: {
  article: ComparisonArticle;
  linkableEntities?: LinkableEntity[];
  content?: ArticleContent | null;
}) {
  const a = article.collegeA;
  const b = article.collegeB;
  const feeFloor = article.feeFloor || feeFloorForCourse(article.course.slug);
  const hasWrittenGuide = Boolean(content?.sections?.length || content?.faqs?.length);
  const scoreA = article.decisionScore?.collegeA || 0;
  const scoreB = article.decisionScore?.collegeB || 0;
  const totalScore = scoreA + scoreB;
  const pieA = scorePercent(scoreA, totalScore);
  const scoreLeader = scoreA === scoreB ? 'equal recorded score' : scoreA > scoreB ? collegeName(a) : collegeName(b);
  const scoreLeaderNode: ReactNode = scoreA === scoreB
    ? 'equal recorded score'
    : scoreA > scoreB
      ? <CollegeName college={a} />
      : <CollegeName college={b} />;
  const scoreAStatus = scoreA >= scoreB ? 'score-success' : 'score-warning';
  const scoreBStatus = scoreB >= scoreA ? 'score-success' : 'score-warning';
  const branchLabel = /B\.? ?Tech|B\.?E\.?/i.test(article.course.name) ? 'B.E.' : article.course.name;
  const sharedExams = (a.exams || []).filter((exam) => (b.exams || []).includes(exam));
  const examLabel = sharedExams[0] || 'the same entrance exam';
  const placementA = recordedPlacement(a);
  const placementB = recordedPlacement(b);

  // Page-scoped: at most one Link per college href; first auto-link mention per entity.
  // Pre-claim so same-slug A/B (self-vs pages) still emit only one profile CTA link.
  const hrefA = collegeHref(a);
  const hrefB = collegeHref(b);
  const usedCollegeHrefs = new Set<string>();
  const allowProfileLinkA = Boolean(hrefA);
  const allowProfileLinkB = Boolean(hrefB && hrefB !== hrefA);
  const sharedUsedKeys = new Set<string>();
  const excludeCollegeHrefs = [hrefA, hrefB].filter(Boolean) as string[];
  const autoLinkOptions: AutoLinkOptions = {
    excludeHrefs: excludeCollegeHrefs,
    sharedUsedKeys
  };

  const comparisonRows: Array<[string, ReactNode, ReactNode]> = [
    ['College name', <CollegeName key="a-name" college={a} />, <CollegeName key="b-name" college={b} />],
    ['Location', [a.location?.city, a.location?.state].filter(Boolean).join(', ') || unavailable, [b.location?.city, b.location?.state].filter(Boolean).join(', ') || unavailable],
    ['Institute type', a.instituteType || unavailable, b.instituteType || unavailable],
    ['Programmes / branches', a.programmes?.length ? `${a.programmes.length} listed` : unavailable, b.programmes?.length ? `${b.programmes.length} listed` : unavailable],
    ['Recorded fees', recordedFee(a, feeFloor), recordedFee(b, feeFloor)],
    ['Entrance exams', a.exams?.length ? <LinkedProse key="a-exams" text={a.exams.join(', ')} entities={linkableEntities} options={autoLinkOptions} /> : unavailable, b.exams?.length ? <LinkedProse key="b-exams" text={b.exams.join(', ')} entities={linkableEntities} options={autoLinkOptions} /> : unavailable],
    ['Average placement', placementA?.average ? packageValue(placementA.average) : unavailable, placementB?.average ? packageValue(placementB.average) : unavailable],
    ['Highest placement', placementA?.highest ? packageValue(placementA.highest) : unavailable, placementB?.highest ? packageValue(placementB.highest) : unavailable],
    ['Ranking', recordedRank(a, article.course.slug), recordedRank(b, article.course.slug)]
  ];
  const nameA = collegeName(a);
  const nameB = collegeName(b);
  const comparisonFaqs: Array<{ question: string; answer: string }> = [
    { question: `Which college is better for ${article.course.name}: ${nameA} or ${nameB}?`, answer: scoreLeader === 'equal recorded score'
      ? `${nameA} and ${nameB} have an equal recorded decision score on this page. Compare the exact ${article.course.name} branch, recorded fees and admission route rather than treating either college as a universal winner.`
      : `${scoreLeader} has the higher recorded evidence score, but that is not a universal ranking. Check branches, comparable fees and the official admission notice before you decide.` },
    ...(a.fees?.length || b.fees?.length ? [{ question: `Which college has lower recorded fees?`, answer: `Fee rows on this page are taken from recorded programme fees and may use different fee types or durations. Compare the matching ${article.course.name} programme, then confirm the current official fee notice.` }] : []),
    { question: `Where are ${nameA} and ${nameB} located?`, answer: [ [a.location?.city, a.location?.state].filter(Boolean).length ? `${nameA} is listed in ${[a.location?.city, a.location?.state].filter(Boolean).join(', ')}` : null, [b.location?.city, b.location?.state].filter(Boolean).length ? `${nameB} is listed in ${[b.location?.city, b.location?.state].filter(Boolean).join(', ')}` : null].filter(Boolean).join('. ') + ( [a.location?.city, a.location?.state, b.location?.city, b.location?.state].filter(Boolean).length ? '.' : 'Locations are shown on each college profile when recorded.') },
    { question: 'Should I treat this comparison as a final admission decision?', answer: 'No. Figures can change by year, branch and quota. Verify fees, eligibility and placements on each official college website before you apply.' }
  ];

    return <section className="college-comparison-article">
    {hasWrittenGuide ? null : <p className="article-intro">This course-wise guide compares recorded programme, fee, admission, placement and ranking evidence for <CollegeName college={a} /> and <CollegeName college={b} />. <LinkedProse text={`Fees and outcomes can change; verify the latest official notification.`} entities={linkableEntities} options={autoLinkOptions} /></p>}
    <div className="comparison-section-heading"><div><p className="eyebrow">AT A GLANCE</p><h2>Quick comparison</h2></div><span className="comparison-course-badge"><LinkedProse text={article.course.name} entities={linkableEntities} options={autoLinkOptions} /></span></div>
    <div className="comparison-table-wrap"><table className="comparison-table"><thead><tr><th>Factor</th><th><span className="comparison-college-head"><CollegeName college={a} /><InstituteLogo src={a.logo} alt={`${collegeName(a)} logo`} /></span></th><th><span className="comparison-college-head"><CollegeName college={b} /><InstituteLogo src={b.logo} alt={`${collegeName(b)} logo`} /></span></th></tr></thead><tbody>{comparisonRows.filter(([, valueA, valueB]) => valueA !== unavailable || valueB !== unavailable).map(([factor, valueA, valueB]) => <tr key={factor}><th scope="row">{factor}</th><td>{valueA}</td><td>{valueB}</td></tr>)}</tbody></table></div>
    <h2>Decision score</h2>
    <div className="comparison-score-panel">
      <div className="comparison-pie" style={{ background: `conic-gradient(var(--success) 0 ${pieA}%, var(--warning) ${pieA}% 100%)` }} role="img" aria-label={`Decision score share: ${collegeName(a)} ${scoreDisplay(scoreA)} and ${collegeName(b)} ${scoreDisplay(scoreB)}`}><span>Score<br /><strong>{scoreDisplay(Math.max(scoreA, scoreB))}</strong></span></div>
      <div className="comparison-score-legend"><p className="score-winner">Higher recorded score: <strong className={scoreA >= scoreB ? 'score-success-text' : 'score-warning-text'}>{scoreLeaderNode}</strong></p><div><i className={`score-dot ${scoreAStatus}`} /><CollegeName college={a} /><strong className={`${scoreAStatus}-text`}>{scoreDisplay(scoreA)} / 100</strong><span className="score-bar"><b className={scoreAStatus} style={{ width: `${Math.min(scoreA, 100)}%` } as CSSProperties} /></span></div><div><i className={`score-dot ${scoreBStatus}`} /><CollegeName college={b} /><strong className={`${scoreBStatus}-text`}>{scoreDisplay(scoreB)} / 100</strong><span className="score-bar"><b className={scoreBStatus} style={{ width: `${Math.min(scoreB, 100)}%` } as CSSProperties} /></span></div></div>
    </div>
    <p>There is no universal winner. The better fit depends on your preferred <LinkedProse text={article.course.name} entities={linkableEntities} options={autoLinkOptions} /> branch, budget, admission route, location and the quality and year of available evidence.</p>
    {hasWrittenGuide ? null : <>
    {(a.fees?.length || b.fees?.length) ? <><h2>Which university has lower comparable fees?</h2><p>Compare the recorded tuition cost, fee type and duration for the same or closely matching programme. Annual charges and total fees should not be treated as equivalent.</p></> : null}
    {(a.programmes?.length || b.programmes?.length) ? <><h2>Which {branchLabel} branches are available?</h2><p>Review the programme names below to find the branch that matches your academic and career goals.</p></> : null}
    </>}
    <h2>Detailed evidence</h2><div className="comparison-detail-grid"><CollegeColumn college={a} entities={linkableEntities} autoLinkOptions={autoLinkOptions} usedCollegeHrefs={usedCollegeHrefs} allowProfileLink={allowProfileLinkA} /><CollegeColumn college={b} entities={linkableEntities} autoLinkOptions={autoLinkOptions} usedCollegeHrefs={usedCollegeHrefs} allowProfileLink={allowProfileLinkB} /></div>
    {hasWrittenGuide ? null : <>
    {(a.programmes?.length || b.programmes?.length) ? <><h2>What are the eligibility requirements?</h2><p>Eligibility is shown for each recorded programme. Requirements can differ by branch, qualification and admission year.</p></> : null}
    {(a.exams?.length || b.exams?.length) ? <><h2>Do both universities accept <LinkedProse text={examLabel} entities={linkableEntities} options={autoLinkOptions} />?</h2><p>Only active programme-to-exam mappings are shown. Confirm the current admission notification before applying.</p></> : null}
    {(a.placements?.length || b.placements?.length) ? <><h2>Which university has better placement evidence?</h2><p>Compare placement years, programme coverage and the available average or highest package records. Different years or coverage levels do not establish a definitive winner.</p></> : null}
    {(a.rankings?.length || b.rankings?.length) ? <><h2>How do their rankings compare?</h2><p>Compare ranking body, category and year. Rankings from different categories or years may not be directly comparable.</p></> : null}
    <h2>Which university is better for different students?</h2>
    <div className="comparison-priorities">
      <p><strong>Lower comparable fee:</strong> Compare programme names, fee type, duration and year. Hostel and additional charges are excluded unless explicitly recorded.</p>
      <p><strong>Preferred branch:</strong> Choose the college listing the branch that matches your goals.</p>
      <p><strong>Placement priority:</strong> Prefer the college with stronger comparable placement records only when programme coverage and years are comparable.</p>
      <p><strong>Admission route:</strong> Use the active course-to-exam mappings shown above and confirm the current official notice.</p>
    </div>
    <h2>What should you verify before admission?</h2>
    <ul><li>Current fee year, duration and included charges.</li><li>Programme-specific eligibility and admission route.</li><li>Placement year, programme coverage and recruiter context.</li><li>Ranking body, category and year.</li></ul>
    <h2>Conclusion</h2>
    <p>{scoreLeader === 'equal recorded score' ? <><CollegeName college={a} className="conclusion-college" /> and <CollegeName college={b} className="conclusion-college" /> have an equal recorded decision score. Your preferred branch, comparable tuition cost, admission route and location should guide the final choice.</> : <><strong className="conclusion-winner">{scoreLeaderNode}</strong> has the higher recorded evidence score, but this does not make it a universal winner. Choose <CollegeName college={a} className="conclusion-college" /> if its available branches, recorded cost and admission route fit your priorities; choose <CollegeName college={b} className="conclusion-college" /> if its programmes, location or placement evidence better match your goals.</>}</p>
    <p className="notice"><strong>Final takeaway:</strong> Compare the exact branch and programme cost first, then verify eligibility, active entrance-exam mappings and the latest official placement information before admission.</p>
    </>}
    <p className="notice"><strong>Data note:</strong> A dash means the information is not available in the current records. This page does not invent values or treat different years and fee types as directly comparable.</p>
    <p><Link prefetch={false} href="/compare-colleges-2026">Compare other colleges side by side →</Link></p>
    {hasWrittenGuide ? null : comparisonFaqs.length ? <><JsonLd data={faqJsonLd(comparisonFaqs)} /><h2>FAQs</h2><div className="cp-faq">{comparisonFaqs.map((f) => <details className="cp-faq-item" key={f.question}><summary><h3>{f.question}</h3></summary><p>{f.answer}</p></details>)}</div></> : null}
  </section>;
}
