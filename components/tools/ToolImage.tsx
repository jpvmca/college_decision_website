import { mediaUrl } from '../../lib/api';

/**
 * Feature image of a tool (its OG image). Tool uploads are stored as webp with a 480px variant next to them
 * ("name.webp" + "name.w480.webp", written by the backend image service), so those get a srcset; any other URL
 * (a relative path, another host) is used as is.
 */
export function toolImageSources(value: string) {
  const src = mediaUrl(value);
  if (!src) return null;
  const isToolUpload = /\/tools\/[^?#]+\.webp$/i.test(src) && !/\.w\d+\.webp$/i.test(src);
  return { src, srcSet: isToolUpload ? `${src.replace(/\.webp$/i, '.w480.webp')} 480w, ${src} 1200w` : undefined };
}

export default function ToolImage({ value, alt, sizes, priority = false, className }: { value: string; alt: string; sizes: string; priority?: boolean; className?: string }) {
  const image = toolImageSources(value);
  if (!image) return null;
  // Stored feature images are 1200x630 (the Open Graph size); width/height reserve the space so nothing shifts.
  return <img
    className={className}
    src={image.src}
    srcSet={image.srcSet}
    sizes={image.srcSet ? sizes : undefined}
    alt={alt}
    width={1200}
    height={630}
    loading={priority ? 'eager' : 'lazy'}
    decoding="async"
  />;
}
