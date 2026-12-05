export type TocEntry = { id: string; text: string };

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };

/** Fallback table of contents: every <h2 id="..."> in the (sanitized) how-it-works and body HTML, in page order. */
export function tocFromHeadings(...htmlParts: Array<string | null | undefined>): TocEntry[] {
  const entries: TocEntry[] = [];
  for (const html of htmlParts) {
    if (!html) continue;
    for (const match of html.matchAll(/<h2\b[^>]*\sid="([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/h2>/gi)) {
      const text = match[2].replace(/<[^>]*>/g, '').replace(/&(?:amp|lt|gt|quot|nbsp|#39);/g, (entity) => ENTITIES[entity] ?? entity).replace(/\s+/g, ' ').trim();
      if (text) entries.push({ id: match[1], text });
    }
  }
  return entries;
}

