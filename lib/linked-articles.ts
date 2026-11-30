import { api } from './api';

/**
 * Admin-linked ("support") articles for a profile page. Comes from article_links via GET /articles/linked.
 * Fetches are tagged with the profile tag (college:/exam:/course:{slug}) plus 'linked-articles', so the backend's
 * save hook (POST /api/admin/cache/clear with tags) refreshes exactly the affected pages.
 */
export type LinkedEntityType = 'institute' | 'exam' | 'course';

export type LinkedArticleCard = {
  slug: string;
  title: string;
  excerpt?: string | null;
  imageUrl?: string | null;
  publishedAt?: string | null;
  articleType?: string;
  source?: 'editorial' | 'publication';
};

const TAG_PREFIX: Record<LinkedEntityType, string> = { institute: 'college', exam: 'exam', course: 'course' };

/** Max cards on a profile when it has no older auto-matched guides; existing guide links are never dropped. */
export const LINKED_ARTICLES_MAX = 6;

export async function getLinkedArticles(type: LinkedEntityType, slug: string, limit = LINKED_ARTICLES_MAX): Promise<LinkedArticleCard[]> {
  try {
    const response = await api<{ data: LinkedArticleCard[] }>(
      `/articles/linked?type=${type}&slug=${encodeURIComponent(slug)}&limit=${limit}`,
      { next: { revalidate: 900, tags: ['articles', 'linked-articles', `${TAG_PREFIX[type]}:${slug}`] } }
    );
    return Array.isArray(response.data) ? response.data : [];
  } catch {
    // Related articles are optional; never fail the profile page for them.
    return [];
  }
}

/** Manual links first (admin order), then the page's existing auto-matched guides; de-duplicated by slug. */
export function mergeLinkedArticles<T extends { slug: string }>(manual: T[], auto: T[], max = LINKED_ARTICLES_MAX): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of [...manual, ...auto]) {
    if (!item?.slug || seen.has(item.slug)) continue;
    seen.add(item.slug);
    out.push(item);
  }
  return out.slice(0, Math.max(max, auto.length));
}
