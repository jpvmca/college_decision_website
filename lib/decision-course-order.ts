/**
 * Display order for the "Course" suggestions in the best-fit finder.
 * decisionCourses is a generated, purely alphabetical catalogue ("B. Chem. Eng." and "Advance Certificate"
 * come before B.Tech and MBA), so students had to hunt for the courses they actually want.
 * Order: popular courses first, then other degrees, then diplomas/certificates, then online programmes.
 */
type Course = { name: string; slug: string };

const POPULAR = [
  'engineering', 'mba', 'medical', 'bba', 'bca', 'commerce', 'arts', 'bsc', 'law', 'bpharm', 'dental', 'nursing',
  'physiotherapy', 'architecture', 'design-ug', 'bams', 'bhms', 'mtech', 'mca', 'msc', 'mcom', 'ma', 'llm', 'mpharm', 'md', 'mds', 'phd'
];
const RANK = new Map(POPULAR.map((slug, index) => [slug, index]));
const ONLINE = /^online\b/i;
const SHORT_TERM = /diploma|certificate|polytechnic|foundation|fellowship|vocational|\bvoc\b/i;

function tier(course: Course) {
  if (RANK.has(course.slug)) return 0;
  if (ONLINE.test(course.name)) return 3;
  if (SHORT_TERM.test(course.name)) return 2;
  return 1;
}

export function sortDecisionCourses<T extends Course>(courses: readonly T[]): T[] {
  return [...courses].sort((a, b) => {
    const ta = tier(a);
    const tb = tier(b);
    if (ta !== tb) return ta - tb;
    if (ta === 0) return (RANK.get(a.slug) as number) - (RANK.get(b.slug) as number);
    return a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true });
  });
}
