/**
 * next/image loader that never uses Vercel's paid image optimizer
 * (/_next/image, which returns 402 once the plan's quota runs out).
 *
 * - Cloudinary: Cloudinary resizes and picks the format itself (free tier).
 * - Unsplash: resized through its own URL parameters.
 * - Anything else (Imgur, /public files): the original file, unchanged.
 *
 * Links saved as http:// are asked for over https://, because browsers block
 * insecure images on our https pages (mixed content).
 */
type LoaderArgs = { src: string; width: number; quality?: number };

// Transformation segments right after /image/upload/, e.g. "f_auto/q_auto/w_1600/"
// or "f_auto,q_auto,w_1600/". Version ("v123/") and folders aren't matched.
const CLOUDINARY_TRANSFORMS = /^(?:(?:[a-z]{1,3}_[^/]+)(?:,[a-z]{1,3}_[^/]+)*\/)+/;

export default function imageLoader({ src: original, width, quality }: LoaderArgs): string {
  const q = quality ?? 75;
  const src = original.startsWith("http://") ? `https://${original.slice(7)}` : original;

  const marker = "/image/upload/";
  if (src.startsWith("https://res.cloudinary.com/") && src.includes(marker)) {
    const [base, rest] = src.split(marker, 2);
    // Drop stored sizing so a smaller request isn't upscaled back to 1600px
    const path = rest.replace(CLOUDINARY_TRANSFORMS, "");
    return `${base}${marker}f_auto,q_${q},c_limit,w_${width}/${path}`;
  }

  if (src.startsWith("https://images.unsplash.com/")) {
    const url = new URL(src);
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", String(q));
    url.searchParams.set("auto", "format");
    if (!url.searchParams.has("fit")) url.searchParams.set("fit", "max");
    return url.toString();
  }

  return src;
}
