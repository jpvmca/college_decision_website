import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { api, imageUrl } from '../../../../lib/api';

/**
 * Link-preview card for a college: 1200x630 JPEG (about 30-60 KB) with the college logo centred on white.
 * The stored logo is a 96 px webp, which WhatsApp/Facebook/LinkedIn reject as a preview image, so crawlers get this
 * card instead. No logo (or any failure) falls back to the site card. Served from /og, which robots.txt allows.
 */
export const runtime = 'nodejs';
export const revalidate = 86400;

const W = 1200;
const H = 630;
const SLUG = /^[a-z0-9][a-z0-9-]{0,200}$/;

async function fallbackCard() {
  return readFile(path.join(process.cwd(), 'public', 'og', 'default.jpg'));
}

function respond(body: Buffer, maxAge: number) {
  return new Response(new Uint8Array(body), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(body.length),
      'Cache-Control': `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=86400`
    }
  });
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SLUG.test(slug)) return new Response('Not found', { status: 404 });
  try {
    const profile = await api<{ data: { institute?: { logo?: string | null } } }>(`/colleges/${encodeURIComponent(slug)}`, {
      next: { revalidate: 1800, tags: ['colleges', 'profiles', `college:${slug}`] },
      signal: AbortSignal.timeout(5000)
    });
    const logo = profile.data?.institute?.logo;
    const source = logo ? imageUrl(logo, 480) : '';
    if (!source || !/^https?:\/\//i.test(source)) return respond(await fallbackCard(), 3600);
    const response = await fetch(source, { signal: AbortSignal.timeout(6000), cache: 'no-store' });
    if (!response.ok) return respond(await fallbackCard(), 3600);
    const logoBuffer = Buffer.from(await response.arrayBuffer());
    const fitted = await sharp(logoBuffer)
      .resize({ width: 760, height: 380, fit: 'inside', withoutEnlargement: false })
      .flatten({ background: '#ffffff' })
      .toBuffer();
    const bar = (height: number) => ({ create: { width: W, height, channels: 3 as const, background: '#0b4aa2' } });
    const card = await sharp({ create: { width: W, height: H, channels: 3, background: '#ffffff' } })
      .composite([
        { input: await sharp(bar(14)).png().toBuffer(), top: 0, left: 0 },
        { input: await sharp(bar(14)).png().toBuffer(), top: H - 14, left: 0 },
        { input: fitted, gravity: 'centre' }
      ])
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();
    return respond(card, 86400);
  } catch {
    try {
      return respond(await fallbackCard(), 600);
    } catch {
      return new Response('Unavailable', { status: 503 });
    }
  }
}
