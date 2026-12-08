/** Link-preview (Open Graph / Twitter) images: always an absolute https URL on the site, JPEG, 1200x630. */
export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export function ogSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/+$/, '');
}

/** Site card used when a page has no image of its own (about 35 KB). */
export function ogDefaultImage() {
  return { url: `${ogSiteUrl()}/og/default.jpg`, width: OG_WIDTH, height: OG_HEIGHT, alt: 'College Decision', type: 'image/jpeg' };
}

/** Per-college card (logo on a 1200x630 canvas); the route falls back to the site card when there is no logo. */
export function ogCollegeImage(slug: string, name: string) {
  return { url: `${ogSiteUrl()}/og/college/${encodeURIComponent(slug)}`, width: OG_WIDTH, height: OG_HEIGHT, alt: `${name} logo`, type: 'image/jpeg' };
}
