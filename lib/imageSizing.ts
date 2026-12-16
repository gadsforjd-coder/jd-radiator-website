// Server-side only: pulls in the generated dimension table (keep it out of
// client bundles — pass the computed factors down as props instead).
import { imageDims } from "./imageDims";

/**
 * How much wider than its frame an object-cover image is drawn: a 16:10 photo
 * in a 3:4 card is cover-scaled to the card HEIGHT, so its rendered width is
 * 4/3 × 1.6 ≈ 2.13 × the card width. `sizes` must describe that rendered
 * width or the browser downloads a candidate too narrow to fill the height
 * (image review #25 / §4). 1 for images narrower than the frame or unknown.
 * Rounded up to 2 decimals so the request never falls short.
 */
export function coverWidthFactor(src: string, frameAspect: number): number {
  const dims = imageDims[src];
  if (!dims) return 1;
  const f = dims[0] / dims[1] / frameAspect;
  return f > 1 ? Math.ceil(f * 100) / 100 : 1;
}

export type GalleryCoverFactors = { main: Record<string, number>; thumb: Record<string, number> };

/**
 * Cover factors for ProductGallery: `main` for scene photos cover-filled in
 * the 3:4 main frame (other images are object-contain → no factor), `thumb`
 * for the 64px square object-cover thumbnails. Only entries ≠ 1 are kept.
 */
export function galleryCoverFactors(images: readonly string[], isCover: (src: string) => boolean): GalleryCoverFactors {
  const main: Record<string, number> = {};
  const thumb: Record<string, number> = {};
  for (const src of images) {
    const m = isCover(src) ? coverWidthFactor(src, 3 / 4) : 1;
    if (m !== 1) main[src] = m;
    const t = coverWidthFactor(src, 1);
    if (t !== 1) thumb[src] = t;
  }
  return { main, thumb };
}
