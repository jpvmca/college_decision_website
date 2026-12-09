/**
 * Display helpers for course-wise NIRF ranks on college cards.
 * Kept in sync with college_decision_backend/src/utils/nirf-rank.ts.
 * Only official NIRF categories we can label correctly are mapped.
 */

export type NirfCategoryName =
  | 'Overall'
  | 'University'
  | 'College'
  | 'Engineering'
  | 'Management'
  | 'Medical'
  | 'Law'
  | 'Pharmacy'
  | 'Architecture'
  | 'Dental';

export const NIRF_CATEGORY_COURSE_IDS: Record<NirfCategoryName, readonly number[]> = {
  Overall: [],
  University: [],
  College: [],
  Engineering: [1, 10, 131],
  Management: [2],
  Medical: [4, 17, 103, 141],
  Law: [6, 9, 18],
  Pharmacy: [11, 14, 118],
  Architecture: [15, 16],
  Dental: [52, 53, 144]
};

const COURSE_TO_CATEGORY = new Map<number, NirfCategoryName>();
for (const [category, ids] of Object.entries(NIRF_CATEGORY_COURSE_IDS) as Array<[NirfCategoryName, readonly number[]]>) {
  for (const id of ids) COURSE_TO_CATEGORY.set(id, category);
}

const BAND_STARTS = new Set([101, 151, 201, 251, 301, 351, 401, 501]);
/** Band widths seen in NIRF data: 101-125 (25), 101-150 / 151-200 / 201-250 / 251-300 (50), 101-200 / 201-300 (100). */
const BAND_WIDTHS = new Set([25, 50, 100]);

function asPositiveInt(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : (Number.isFinite(n) && n > 0 ? Math.trunc(n) : null);
}

const SLUG_TO_CATEGORY: Record<string, NirfCategoryName> = {
  engineering: 'Engineering',
  mtech: 'Engineering',
  'b-chem-eng': 'Engineering',
  mba: 'Management',
  mbbs: 'Medical',
  medical: 'Medical',
  md: 'Medical',
  'medical-pg': 'Medical',
  'master-of-surgery': 'Medical',
  llb: 'Law',
  'ba-llb': 'Law',
  'integrated-law': 'Law',
  llm: 'Law',
  bpharm: 'Pharmacy',
  mpharm: 'Pharmacy',
  pharmacy: 'Pharmacy',
  barch: 'Architecture',
  march: 'Architecture',
  bds: 'Dental',
  mds: 'Dental',
  'diploma-in-dental': 'Dental'
};

export function nirfCategoryForCourseId(courseId: unknown): NirfCategoryName | null {
  const id = asPositiveInt(courseId);
  return id ? COURSE_TO_CATEGORY.get(id) || null : null;
}

export function nirfCategoryForCourseSlug(slug: unknown): NirfCategoryName | null {
  const key = String(slug || '').trim().toLowerCase();
  return key ? SLUG_TO_CATEGORY[key] || null : null;
}

/**
 * NIRF publishes exact ranks for roughly the top 100 and bands beyond that. A band is stored as
 * rank = band start, out_of = band end (e.g. 151 / 200 means "151-200"), so it must not be read as
 * "#151 out of 200". Rule: the rank is a band start (101, 151, 201, ...) and the span is 25, 50 or 100.
 * The 2020-21 "76-100" band (76 / 100) is recognised only for editions up to 2021, because from 2022
 * the top 100 are exact ranks. 51 / 100 is always an exact rank 51 of 100.
 */
export function nirfBandRange(rank: unknown, outOf: unknown, year?: unknown): { from: number; to: number } | null {
  const r = asPositiveInt(rank);
  const o = asPositiveInt(outOf);
  if (!r || !o || o <= r) return null;
  if (BAND_STARTS.has(r) && BAND_WIDTHS.has(o - r + 1)) return { from: r, to: o };
  const y = asPositiveInt(year);
  if (r === 76 && o === 100 && y && y <= 2021) return { from: r, to: o };
  return null;
}

export function isNirfBand(rank: unknown, outOf: unknown, year?: unknown): boolean {
  return nirfBandRange(rank, outOf, year) !== null;
}

export function formatNirfRankValue(rank: unknown, outOf: unknown, year?: unknown): string | null {
  const r = asPositiveInt(rank);
  if (!r) return null;
  const band = nirfBandRange(r, outOf, year);
  if (band) return `${band.from}-${band.to}`;
  return String(r);
}

export function formatNirfLabel(parts: {
  year?: number | string | null;
  category?: string | null;
  courseId?: number | string | null;
  rank: unknown;
  outOf?: unknown;
}): string | null {
  const value = formatNirfRankValue(parts.rank, parts.outOf, parts.year);
  const category = String(parts.category || nirfCategoryForCourseId(parts.courseId) || '').trim();
  if (!value || !category) return null;
  const year = asPositiveInt(parts.year);
  return year ? `NIRF ${year} ${category} #${value}` : `NIRF ${category} #${value}`;
}

/** Prefer a backend-provided label; otherwise format from rank / category / year. */
export function displayNirfLabel(parts: {
  label?: string | null;
  year?: number | string | null;
  category?: string | null;
  courseId?: number | string | null;
  rank?: unknown;
  outOf?: unknown;
}): string | null {
  const ready = String(parts.label || '').trim();
  if (ready) return ready;
  if (parts.rank == null || parts.rank === '') return null;
  return formatNirfLabel({
    year: parts.year,
    category: parts.category,
    courseId: parts.courseId,
    rank: parts.rank,
    outOf: parts.outOf
  });
}

/**
 * Plain text for any ranking row ("131 / 200" or, for a NIRF band, "band 151–200").
 * out_of is shown only when it is a real list size (>= rank, not a year pasted into the column).
 */
export function formatRankText(body: unknown, rank: unknown, outOf: unknown, year?: unknown): string {
  const r = asPositiveInt(rank);
  if (!r) return '';
  const o = asPositiveInt(outOf);
  if (String(body || '').toLowerCase() === 'nirf') {
    const band = nirfBandRange(r, o, year);
    if (band) return `band ${band.from}–${band.to}`;
  }
  const validOutOf = o && o >= r && !(r < 1000 && o >= 1990 && o <= 2035) ? o : null;
  return validOutOf ? `${r} / ${validOutOf}` : String(r);
}
