'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import type { ToolEngineProps } from '../../lib/tools/registry';
import CollegeDecisionCard, { type CollegeDecisionResult } from '../CollegeDecisionCard';
import CollegeApply from '../CollegeApply';
import type { ApplyCourse } from '../../lib/college-apply';

type ExamMeta = { slug: string; name: string };
type Combo = {
  course_id: number; course_slug: string; course_name: string; exam_slug: string; exam_name: string;
  kind?: 'rank' | 'percentile'; year?: number; exam_year?: number; levels?: number[];
  quotas?: string[]; defaultQuotas?: string[]; hasHomeState?: boolean;
  years?: Array<{ year: number; exam_year: number; colleges: number; rounds?: number[] }>;
};
type FinderData = {
  facets?: { categories?: Array<{ code: string; label: string } | string>; quotas?: Array<{ code: string; label: string }>; states?: string[]; branches?: string[] };
  matched?: Array<{ name: string; slug: string; city?: string | null; state?: string | null; programmes?: Array<{ program_name: string; closing?: number; opening?: number | null; round?: number }> | string[]; fee?: number | null; requirement?: { overall?: number | null }; source_url?: string | null; institute_id?: number }>;
  nearMiss?: Array<{ name: string; slug: string; city?: string | null; state?: string | null; programmes?: Array<{ program_name: string; closing?: number; opening?: number | null }> | string[] }>;
  totalColleges?: number; inScope?: number; year?: number; examYear?: number;
  coverage?: { collegesCovered: number; collegesAcrossYears: number; missingColleges: Array<{ institute_id: number; name: string; slug: string }> };
};
type GenericData = {
  exam?: { name: string }; metric?: 'rank' | 'score' | 'percentile'; examYear?: number; applied?: { year?: number; category?: string; quota?: string | null };
  years?: number[];
  data?: Array<{ institute_id: number; institute_name: string; published_slug: string | null; city?: string | null; state?: string | null; best_value: number | string | null; best?: { source_url?: string | null } | null }>;
  pagination?: { total: number; perPage: number; page?: number; totalPages: number };
};
type Values = { value: string; category: string; quota: string; homeState: string; gender: string; branch: string; varc: string; dilr: string; qa: string };
type YearChoice = 'latest' | 'last3' | string;
const EMPTY: Values = { value: '', category: 'OPEN', quota: '', homeState: '', gender: 'GENDER_NEUTRAL', branch: '', varc: '', dilr: '', qa: '' };
const GENERIC = new Set(['cuet', 'cuet-ug', 'neet', 'neet-ug']);
const CATEGORY_LABELS: Record<string, string> = {
  OPEN: 'General / Open', EWS: 'EWS', OBC_NCL: 'OBC-NCL', SC: 'SC', ST: 'ST', PWD: 'PwD',
  OPEN_PWD: 'General PwD', EWS_PWD: 'EWS PwD', OBC_NCL_PWD: 'OBC-NCL PwD', SC_PWD: 'SC PwD', ST_PWD: 'ST PwD'
};

function labelFor(slug: string, name: string) {
  if (slug === 'cat') return `${name} percentile`;
  if (slug === 'jee-main' || slug === 'clat') return `${name} rank`;
  if (slug === 'cuet-ug') return `${name} score`;
  if (slug === 'neet') return `${name} rank`;
  return `${name} score/rank`;
}

export default function CollegePredictor({ config, exam, publishedExams, initialCombos }: ToolEngineProps) {
  const examSlug = typeof config?.exam_slug === 'string' ? config.exam_slug : exam?.slug;
  const examName = exam?.name || examSlug?.toUpperCase() || 'exam';
  const isGeneric = Boolean(examSlug && GENERIC.has(examSlug));
  const seedCombos: Combo[] = (initialCombos || []).map((combo) => combo as Combo);
  const [combos, setCombos] = useState<Combo[]>(seedCombos);
  const [selected, setSelected] = useState(String(seedCombos[0]?.course_id || ''));
  const [values, setValues] = useState<Values>(EMPTY);
  const [facets, setFacets] = useState<FinderData['facets']>();
  const [result, setResult] = useState<FinderData | GenericData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(examSlug && !seedCombos.length));
  const [submitted, setSubmitted] = useState(false);
  const [yearChoice, setYearChoice] = useState<YearChoice>('latest');
  const [yearResults, setYearResults] = useState<FinderData[]>([]);
  const [genericPage, setGenericPage] = useState(1);
  const [genericYear, setGenericYear] = useState('');
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!examSlug || isGeneric) { setLoading(false); return; }
    let active = true;
    fetch(`/api/college-predictor/combos?exam=${encodeURIComponent(examSlug)}`, { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((body: { percentile?: Combo[]; closing?: Combo[] } | null) => {
        if (!active) return;
        const all = [...(body?.percentile || []).map((c) => ({ ...c, kind: 'percentile' as const })), ...(body?.closing || [])];
        setCombos(all);
        setSelected(String(all[0]?.course_id || ''));
        setYearChoice(all[0]?.years?.[0]?.year ? String(all[0].years[0].year) : 'latest');
      })
      .catch(() => { if (active) setError('Could not load the available cutoff coverage.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [examSlug, isGeneric]);

  const combo = combos.find((c) => String(c.course_id) === selected) || combos[0];
  const options = useMemo(() => Array.from(new Map(combos.map((c) => [c.course_id, c])).values()), [combos]);
  const kind = combo?.kind || (examSlug === 'cat' ? 'percentile' : 'rank');
  const mode = isGeneric ? 'generic' : kind;
  const genericIsRank = examSlug === 'neet';
  const facetsFor = (data: FinderData | null) => data?.facets;
  // "Default" is what the finder searches when no quota is chosen (e.g. All India + Other State for JEE Main).
  const defaultQuotaLabel = (() => {
    const names = (combo?.defaultQuotas || []).map((code) => facets?.quotas?.find((q) => q.code === code)?.label || code);
    return names.length ? `Default (${names.join(' + ')})` : 'All quotas';
  })();
  const set = (key: keyof Values) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((old) => ({ ...old, [key]: event.target.value }));

  useEffect(() => {
    if (!combo || isGeneric) return;
    const endpoint = kind === 'percentile' ? '/api/percentile-finder' : '/api/closing-finder';
    const params = new URLSearchParams({ course: String(combo.course_id), exam: combo.exam_slug });
    if (kind !== 'percentile') params.set('kind', 'rank');
    const latestYear = combo.years?.[0]?.year ?? combo.year;
    if (latestYear) params.set('year', String(latestYear));
    fetch(`${endpoint}?${params}`, { cache: 'no-store' }).then((response) => response.ok ? response.json() : null)
      .then((data: FinderData | null) => setFacets(facetsFor(data))).catch(() => undefined);
  }, [combo, isGeneric, kind]);

  const generic = result as GenericData | null;
  const finder = result as FinderData | null;
  // Keep this hook above all conditional returns. Generic predictors transition from loading to ready;
  // placing it below an early return causes a React hooks-order crash on CUET and NEET.
  useEffect(() => {
    const hasResults = isGeneric
      ? Boolean(generic?.data?.length)
      : yearResults.some((yearResult) => Boolean(yearResult.matched?.length));
    if (!submitted || !hasResults) return;
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [generic?.data?.length, isGeneric, submitted, yearResults]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const n = Number(values.value);
    const max = isGeneric ? (genericIsRank ? 5_000_000 : 1000) : mode === 'rank' ? 5_000_000 : 100;
    if (!values.value || !Number.isFinite(n) || n <= 0 || n > max) {
      setError(isGeneric ? (genericIsRank ? 'Enter a valid rank.' : 'Enter a score between 0 and 1000.') : mode === 'rank' ? 'Enter a valid rank.' : 'Enter a value between 0 and 100.');
      return;
    }
    setError(''); setSubmitted(true); setResult(null); setYearResults([]);
    try {
      if (isGeneric) {
        const year = genericYear ? `&year=${encodeURIComponent(genericYear)}` : '';
        const response = await fetch(`/api/exam-cutoffs?slug=${encodeURIComponent(examSlug!)}&perPage=20&page=1&value=${encodeURIComponent(String(n))}${year}`, { cache: 'no-store' });
        if (!response.ok) throw new Error('request');
        const data = await response.json() as GenericData;
        setResult(data);
        setGenericPage(1);
        if (!genericYear && data.applied?.year) setGenericYear(String(data.applied.year));
      } else {
        const endpoint = mode === 'percentile' ? '/api/percentile-finder' : '/api/closing-finder';
        const years = yearChoice === 'last3' ? (combo.years || []).slice(0, 3).map((item) => item.year) : [
          yearChoice === 'latest' ? (combo.years?.[0]?.year ?? combo.year) : Number(yearChoice)
        ];
        const responses = await Promise.all(years.filter(Boolean).map(async (year) => {
          const params = new URLSearchParams({ course: String(combo.course_id), exam: combo.exam_slug, [mode === 'percentile' ? 'percentile' : 'value']: String(n), year: String(year) });
          if (mode === 'rank') params.set('kind', 'rank');
          (['category', 'quota', 'homeState', 'gender', 'branch', 'varc', 'dilr', 'qa'] as const).forEach((key) => { if (values[key]) params.set(key, values[key]); });
          const response = await fetch(`${endpoint}?${params}`, { cache: 'no-store' });
          if (!response.ok) throw new Error('request');
          return response.json() as Promise<FinderData>;
        }));
        setYearResults(responses);
        setResult(responses[0] || null);
      }
    } catch { setError('Could not load results. Please try again.'); }
  }

  if (!examSlug) return <section className="tools-predictor-directory" aria-labelledby="predictor-directory-heading">
    <h2 id="predictor-directory-heading">Published exam predictors</h2>
    <p>Choose an exam to check colleges using the cutoff data currently published on the site.</p>
    {publishedExams?.length ? <ul className="tools-cards">
      {publishedExams.map((item) => <li key={item.id} className="tools-card">
        {item.image ? <Link prefetch={false} href={item.fullPath} className="tools-card-media" tabIndex={-1} aria-hidden="true">
          {/* Feature image (1200x630). width/height reserve the space; the 480px variant is used on phones. */}
          <img src={item.image.src} srcSet={item.image.srcSet} sizes={item.image.srcSet ? '(min-width: 1100px) 360px, (min-width: 700px) 45vw, 100vw' : undefined} alt="" width={1200} height={630} loading="lazy" decoding="async" />
        </Link> : null}
        <h3><Link prefetch={false} href={item.fullPath}>{item.title}</Link></h3>
        {item.shortDescription ? <p>{item.shortDescription}</p> : null}
        <Link prefetch={false} className="tools-card-link" href={item.fullPath} aria-label={`Open ${item.title}`}>Open predictor →</Link>
      </li>)}
    </ul> : <p className="muted">No exam predictor is published yet.</p>}
  </section>;
  if (loading) return <section className="tools-soon" aria-busy="true"><h2>College Predictor</h2><p>Loading available cutoff coverage…</p></section>;
  if (!isGeneric && !combos.length) return <section className="tools-soon"><h2>College Predictor</h2><p>No published cutoff combination is currently available for {examName}.</p></section>;

  const selectedYears = combo?.years || [];
  const resultSets = yearResults.length ? yearResults : finder ? [finder] : [];
  const rows = generic?.data || [];
  const genericMetric = generic?.metric || 'rank';

  async function loadMoreGeneric() {
    if (!generic || !examSlug || !generic.pagination || genericPage >= generic.pagination.totalPages) return;
    const nextPage = genericPage + 1;
    const year = genericYear ? `&year=${encodeURIComponent(genericYear)}` : '';
    const value = values.value ? `&value=${encodeURIComponent(values.value)}` : '';
    const response = await fetch(`/api/exam-cutoffs?slug=${encodeURIComponent(examSlug)}&perPage=20&page=${nextPage}${year}${value}`, { cache: 'no-store' });
    if (!response.ok) return;
    const next = await response.json() as GenericData;
    setResult({ ...next, data: [...(generic.data || []), ...(next.data || [])] });
    setGenericPage(nextPage);
  }
  const note = typeof config?.limited_data_note === 'string' ? config.limited_data_note : 'Coverage depends on the published cutoff records available for this exam.';
  return <section className="tools-soon" aria-labelledby="predictor-heading">
    <h2 id="predictor-heading">College Predictor</h2>
    <p>Use published cutoff records to identify colleges where your {labelFor(examSlug, examName)} may be within the recorded range.</p>
    {examSlug === 'clat' ? <p className="tools-predictor-note"><strong>CLAT All India Rank only:</strong> State/domicile quota seats are not included. Enter your rank after the CLAT result. You can try an expected rank to explore.</p> : null}
    <form onSubmit={submit} className="finder-form">
      <div className="finder-grid">
        {isGeneric && generic?.years?.length ? <label className="finder-field"><span>Cutoff year</span><select value={genericYear} onChange={(e) => { setGenericYear(e.target.value); setResult(null); }}>
          {generic.years.map((year) => <option key={year} value={year}>{year}</option>)}
        </select></label> : null}
        {!isGeneric && <label className="finder-field"><span>Course</span><select value={selected} onChange={(e) => { setSelected(e.target.value); setResult(null); }}>{
          options.map((c) => <option key={c.course_id} value={c.course_id}>{c.course_name}</option>)
        }</select></label>}
        {!isGeneric && <label className="finder-field"><span>Cutoff year</span><select value={yearChoice} onChange={(e) => { setYearChoice(e.target.value); setResult(null); setYearResults([]); }}>
          <option value="latest">Latest available</option>
          {(selectedYears || []).map((item) => <option key={item.year} value={item.year}>Exam {item.exam_year} · Admission {item.year}</option>)}
          {(selectedYears.length > 1) && <option value="last3">Last 3 years</option>}
        </select></label>}
        <label className="finder-field"><span>{isGeneric ? `${labelFor(examSlug!, examName)} *` : `${kind === 'percentile' ? 'Percentile' : 'Rank'} *`}</span>
          <input type="number" min={0} step={isGeneric ? (genericIsRank ? 1 : 0.01) : kind === 'rank' ? 1 : 0.01} required value={values.value} onChange={set('value')} placeholder={isGeneric ? (genericIsRank ? 'e.g. 25000' : 'e.g. 680') : kind === 'rank' ? 'e.g. 25000' : 'e.g. 92.5'} /></label>
        {!isGeneric && <label className="finder-field"><span>Category</span><select value={values.category} onChange={set('category')}>
          {(facets?.categories || [{ code: 'OPEN', label: 'General / Open' }]).map((c) => {
            const option = typeof c === 'string' ? { code: c, label: CATEGORY_LABELS[c] || c } : c;
            return <option key={option.code} value={option.code}>{option.label}</option>;
          })}
        </select></label>}
        {!isGeneric && kind === 'rank' && <label className="finder-field"><span>Quota (optional)</span><select value={values.quota} onChange={set('quota')}>
          <option value="">{defaultQuotaLabel}</option>
          {(facets?.quotas || []).map((q) => <option key={q.code} value={q.code}>{q.label}</option>)}
        </select></label>}
        {!isGeneric && kind === 'rank' && facets?.states?.length ? <label className="finder-field"><span>Home state (optional)</span><select value={values.homeState} onChange={set('homeState')}>
          <option value="">All states</option>
          {facets.states.map((state) => <option key={state} value={state}>{state}</option>)}
        </select></label> : null}
        {!isGeneric && kind === 'rank' && <label className="finder-field"><span>Branch (optional)</span><select value={values.branch} onChange={set('branch')}>
          <option value="">All branches</option>
          {(facets?.branches || []).map((b) => <option key={b} value={b}>{b}</option>)}
        </select></label>}
        {!isGeneric && kind === 'percentile' && examSlug === 'cat' ? <>
          <label className="finder-field"><span>VARC percentile (optional)</span><input type="number" min={0} max={100} step={0.01} value={values.varc} onChange={set('varc')} placeholder="e.g. 85" /></label>
          <label className="finder-field"><span>DILR percentile (optional)</span><input type="number" min={0} max={100} step={0.01} value={values.dilr} onChange={set('dilr')} placeholder="e.g. 85" /></label>
          <label className="finder-field"><span>QA percentile (optional)</span><input type="number" min={0} max={100} step={0.01} value={values.qa} onChange={set('qa')} placeholder="e.g. 85" /></label>
        </> : null}
      </div>
      {error && <p role="alert" className="finder-error">{error}</p>}
      <button type="submit" className="button primary">{submitted ? 'Update results' : 'Find colleges'}</button>
    </form>
    {result && !isGeneric && <div ref={resultsRef} className="tools-predictor-results"><h3>Published cutoff matches</h3><p>{examSlug === 'cat' ? `${finder?.matched?.length || 0} colleges meet the minimum shortlisting percentile. This does not guarantee a PI call or admission.` : `${finder?.matched?.length || 0} colleges matched. Results are estimates based on recorded closing ranks, not admission guarantees.`}</p>{examSlug === 'cat' ? <p className="tools-predictor-note">{values.varc || values.dilr || values.qa ? 'Sectional cutoffs checked for the values entered.' : 'Sectional cutoffs not checked.'}</p> : null}{resultSets.map((set, index) => {
      const year = set.year || set.examYear || selectedYears[index]?.year;
      const examYear = set.examYear || year;
      const covered = set.coverage?.collegesCovered ?? set.matched?.length ?? 0;
      const coverageText = examSlug === 'clat' ? `${covered} colleges covered in this year, not all NLUs. State/domicile quota seats are not included.` : `${covered} colleges with published cutoff records in this year.`;
      return <section className="tools-predictor-year" key={year || index}><h4>{examSlug?.toUpperCase()} {examYear} · Admission {year || 'year'} · {set.matched?.length || 0} {examSlug === 'cat' ? 'meet minimum' : 'matched'}</h4><p className="tools-predictor-coverage"><strong>{coverageText}</strong></p><TieredCollegeLists rows={set.matched || []} rank={nFrom(values.value)} metric={kind === 'rank' ? 'Rank' : 'Percentile'} courseId={combo?.course_id} courseName={combo?.course_name} year={year} context={{ candidate: nFrom(values.value), category: values.category, quota: values.quota }} /><MissingCollegeList rows={set.coverage?.missingColleges || []} year={year} /></section>;
    })}</div>}
    {result && isGeneric && <div ref={resultsRef} className="tools-predictor-results"><h3>Recorded cutoff matches</h3><p>Showing {rows.length} of {generic?.pagination?.total || rows.length} matching colleges. The API reports this metric as <strong>{genericMetric}</strong> for {generic?.examYear || generic?.applied?.year || 'the latest available year'}.</p><CollegeList rows={rows.map((r) => ({ id: r.institute_id, name: r.institute_name, slug: r.published_slug || '', city: r.city, state: r.state, cutoff: r.best_value, source_url: r.best?.source_url }))} metric={genericMetric} context={{ candidate: nFrom(values.value), category: generic?.applied?.category, quota: generic?.applied?.quota || undefined }} /><LoadMoreGenericButton pagination={generic?.pagination} page={genericPage} onLoad={loadMoreGeneric} /></div>}
    <p className="muted"><strong>Coverage and source:</strong> {note} These are historical or published cutoffs, not a prediction or admission guarantee. Verify current counselling rules, category, quota, seat type, course and round on the official source before applying.</p>
  </section>;
}

type PredictorRow = { institute_id?: number; id?: number; name: string; slug: string; city?: string | null; state?: string | null; programmes?: Array<{ program_name: string; closing?: number; opening?: number | null; round?: number }> | string[]; cutoff?: number | string | null; requirement?: { overall?: number | null }; fee?: number | null; source_url?: string | null };

function nFrom(value: string) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function MissingCollegeList({ rows, year }: { rows: Array<{ institute_id: number; name: string; slug: string }>; year?: number }) {
  if (!rows.length) return null;
  return <details className="tools-predictor-missing"><summary>Cutoff not available for {year || 'this year'} ({rows.length} colleges)</summary><ul>{rows.map((row) => <li key={row.institute_id}>{row.slug ? <a href={`/colleges/${row.slug}`}>{row.name}</a> : row.name}</li>)}</ul></details>;
}

type PredictorContext = { candidate?: number | null; category?: string; quota?: string };

function TieredCollegeLists({ rows, rank, metric, courseId, courseName, year, context }: { rows: PredictorRow[]; rank: number | null; metric: string; courseId?: number; courseName?: string; year?: number; context?: PredictorContext }) {
  const { cards } = usePredictorCards(rows, courseId, courseName);
  if (!rows.length) return <p>Cutoff not available for {year || 'this year'}.</p>;
  if (!cards.length) return <div className="tools-predictor-list"><article className="article-card"><h4>Loading college details…</h4><p className="muted">Preparing the same college listing cards used across the site.</p></article></div>;
  if (metric !== 'Rank' || rank === null) return <div className="tools-predictor-list">{cards.map((card, index) => renderPredictorCard(card, rows[index], metric, index, context))}</div>;
  const groups = { safe: [] as PredictorRow[], target: [] as PredictorRow[], dream: [] as PredictorRow[] };
  rows.forEach((row) => {
    const closing = Number(typeof row.programmes?.[0] === 'object' ? row.programmes[0]?.closing : row.requirement?.overall);
    if (!Number.isFinite(closing) || closing <= 0) return;
    if (rank <= 0.85 * closing) groups.safe.push(row);
    else if (rank <= closing) groups.target.push(row);
    else if (rank <= 1.15 * closing) groups.dream.push(row);
  });
  const byId = new Map(cards.map((card, index) => [rows[index]?.id || rows[index]?.institute_id, { card, row: rows[index] }]));
  return <div className="tools-predictor-tiers">
    {([['safe', 'Safe', 'Your rank is at least 15% better than the recorded closing rank.'], ['target', 'Target', 'Your rank is within the recorded closing-rank range.'], ['dream', 'Dream', 'Your rank is up to 15% beyond the recorded closing rank.']] as const).map(([key, label, explanation]) =>
      <section className="tools-predictor-tier" key={key}><h5>{label}</h5><p className="tools-predictor-tier-note">{explanation} This is an estimate, not an official category.</p><div className="tools-predictor-list">{groups[key].map((row, index) => {
        const item = byId.get(row.id || row.institute_id);
        return item ? renderPredictorCard(item.card, item.row, metric, index, context) : <article className="article-card" key={`${row.name}-${index}`}><h4>{row.name}</h4><p>College details are not currently available.</p></article>;
      })}</div></section>
    )}
  </div>;
}

function CollegeList({ rows, metric, courseId, context }: { rows: PredictorRow[]; metric: string; courseId?: number; context?: PredictorContext }) {
  if (!rows.length) return <p>No matching colleges were returned for these inputs.</p>;
  return <PredictorCollegeList rows={rows.slice(0, 20)} metric={metric} courseId={courseId} context={context} />;
}

function LoadMoreGenericButton({ pagination, page, onLoad }: { pagination?: GenericData['pagination']; page: number; onLoad: () => void }) {
  if (!pagination || page >= pagination.totalPages) return null;
  return <button type="button" className="button secondary tools-predictor-load-more" onClick={onLoad}>Load more colleges</button>;
}

type CollegeDetails = { institute: { id: number; full_name: string; display_name: string | null; slug: string; institute_type: string | null; logo?: string | null; city: string | null; state: string | null }; programmes: Array<{ id: number; name: string; duration?: number | string | null; eligibility?: string | null; course_id: number; course_name?: string | null }>; fees?: Array<{ programme_id: number; total?: number | string | null; fees?: number | string | null }>; placements?: Array<{ programme_id: number; average_package?: number | string | null; highest_package?: number | string | null }>; rankings?: Array<{ course_id?: number; rank?: number | string | null; out_of?: number | string | null; year?: number | string | null; ranking_body?: string | null }>; exams?: Array<{ name: string }> };

function PredictorCollegeList({ rows, metric, courseId, context }: { rows: PredictorRow[]; metric: string; courseId?: number; context?: PredictorContext }) {
  const { cards } = usePredictorCards(rows, courseId);
  if (!cards.length) return <p className="tools-predictor-loading">Loading college details…</p>;
  return <div className="tools-predictor-list">{cards.map((card, index) => renderPredictorCard(card, rows[index], metric, index, context))}</div>;
}

/** A listing card plus the course the Apply button should open the enquiry popup with (null = not known, no button). */
type PredictorCard = CollegeDecisionResult & { applyCourse?: ApplyCourse | null };

function usePredictorCards(rows: PredictorRow[], courseId?: number, courseName?: string) {
  const [cards, setCards] = useState<Array<PredictorCard | null>>([]);
  const ids = rows.map((row) => row.id || row.institute_id).filter((id): id is number => Boolean(id));
  const idsKey = ids.join(',');
  useEffect(() => {
    let active = true;
    fetch(`/api/college-predictor/details?instituteIds=${ids.join(',')}`, { cache: 'no-store' })
      .then((response) => response.ok ? response.json() as Promise<{ data?: Array<CollegeDetails & { institute: CollegeDetails['institute'] }> }> : null)
      .then((body) => {
        if (!body?.data) return;
        const byId = new Map(body.data.map((item) => [item.institute.id, item]));
        const loaded = rows.map((row) => {
          const details = byId.get(row.id || row.institute_id || 0);
          if (!details) return fallbackCard(row, courseId, courseName);
        // Never borrow another course's details for a cutoff row. If the college has no
        // programme for the selected predictor course, keep the card as an unverified fallback.
        const programme = courseId
          ? details?.programmes?.find((item) => item.course_id === courseId)
          : details?.programmes?.[0];
        if (!details?.institute || !programme) return fallbackCard(row, courseId, courseName);
        const fee = Array.isArray(details.fees) ? details.fees.find((item) => item.programme_id === programme.id) : undefined;
        const placement = Array.isArray(details.placements) ? details.placements.find((item) => item.programme_id === programme.id) : undefined;
        const ranking = Array.isArray(details.rankings) ? details.rankings.find((item) => item.course_id === programme.course_id) || details.rankings[0] : undefined;
        // Apply for the course the predictor is about (e.g. MBA/PGDM for CAT); without one, for this college's first programme's course.
        const applyProgramme = courseId ? details.programmes.find((item) => item.course_id === courseId) : programme;
        const applyCourse: ApplyCourse | null = courseId
          ? { id: courseId, name: applyProgramme?.course_name || courseName || 'Selected course' }
          : programme.course_id ? { id: programme.course_id, name: programme.course_name || programme.name } : null;
        return {
          applyCourse,
          instituteId: details.institute.id, courseId: programme.course_id, programmeId: programme.id,
          instituteName: details.institute.display_name || details.institute.full_name, publishedSlug: details.institute.slug,
          instituteType: details.institute.institute_type, logo: details.institute.logo || null, city: details.institute.city, state: details.institute.state,
          programmeName: programme.name || programme.course_name || 'College programme', duration: programme.duration == null ? null : String(programme.duration),
          lowestFee: fee?.total ?? fee?.fees ?? null, averageYearFee: null, averagePackage: placement?.average_package ?? null,
          highestPackage: placement?.highest_package ?? null, nirfRank: ranking?.ranking_body === 'nirf' ? ranking.rank ?? null : null,
          nirfOutOf: ranking?.ranking_body === 'nirf' ? ranking.out_of ?? null : null, nirfYear: ranking?.ranking_body === 'nirf' ? ranking.year ?? null : null,
          nirfCategory: null, nirfBand: null, nirfLabel: null, reviewCount: null, averageRating: null, eligibility: programme.eligibility || null,
          admissionRoutes: Array.isArray(details.exams) ? details.exams.map((exam) => exam.name).join(', ') || null : null
        } satisfies PredictorCard;
        });
        if (active) setCards(loaded);
      })
      .catch(() => { if (active) setCards(rows.map((row) => fallbackCard(row, courseId, courseName))); });
    return () => { active = false; };
  }, [courseId, courseName, idsKey]);
  return { cards };
}

function fallbackCard(row: PredictorRow, courseId?: number, courseName?: string): PredictorCard {
  return {
    applyCourse: courseId ? { id: courseId, name: courseName || 'Selected course' } : null,
    instituteId: row.id || row.institute_id || 0,
    courseId: courseId || 0,
    programmeId: 0,
    instituteName: row.name,
    publishedSlug: row.slug || null,
    instituteType: null,
    logo: null,
    city: row.city || null,
    state: row.state || null,
    programmeName: 'Published cutoff record',
    duration: null,
    lowestFee: null,
    averagePackage: null,
    eligibility: null,
    admissionRoutes: null
  };
}

function renderPredictorCard(card: PredictorCard | null, row: PredictorRow | undefined, metric: string, index: number, context?: PredictorContext) {
  const programme = row?.programmes?.[0];
  const recorded = typeof programme === 'object' ? programme.closing : row?.cutoff ?? row?.requirement?.overall;
  const round = typeof programme === 'object' ? programme.round : undefined;
  return card
    ? <div key={`${card.instituteId}-${index}`} className="tools-predictor-card-wrap"><div className="tools-predictor-cutoff-meta"><span>Minimum {metric} <b>{recorded ?? 'Not listed'}</b></span>{context?.candidate != null ? <span>Your {metric} <b>{context.candidate}</b></span> : null}{context?.category ? <span>Category <b>{context.category}</b></span> : null}{context?.quota ? <span>Quota <b>{context.quota}</b></span> : null}{round ? <span>Round <b>{round}</b></span> : null}</div><CollegeDecisionCard item={card} showReviews={false} showCompare={true} showApply={false} feeLabel="Recorded fee" />{row?.source_url ? <p className="tools-predictor-source"><a href={row.source_url} target="_blank" rel="noopener noreferrer">View cutoff source</a></p> : null}{card.publishedSlug && card.applyCourse ? <div className="tools-predictor-apply"><CollegeApply collegeSlug={card.publishedSlug} collegeName={card.instituteName} courses={[card.applyCourse]} label="Apply now" /></div> : null}</div>
    : <article className="article-card" key={`${row?.name || 'college'}-${index}`}><h4>{row?.name}</h4><p>{[row?.city, row?.state].filter(Boolean).join(', ') || 'India'}</p><p className="muted">College details are not currently available.</p></article>;
}
