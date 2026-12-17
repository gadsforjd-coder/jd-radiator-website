// Scene photos (scene-*.jpg) are cropped to fill the 3:4 frame (list card +
// product gallery main frame). Default crop is centred; wide shots where the
// radiator sits off-centre get an explicit object-position (鲁总/店小二 12-09).
// It also applies to the list card (object-cover 3:4) for the hero photo.
export const imageObjectPosition: Record<string, string> = {
  "/assets/products/jd5022/scene-1.jpg": "75% center",
  // JDSC curved radiator sits ~27–33% from the left of the bedroom shot; a
  // centred 3:4 crop cut it at the card's left edge (image review #02).
  "/assets/products/jdsc/hero.jpg": "30% center",
};

export function isSceneImage(src: string): boolean {
  return /\/scene-\d+\.jpg$/.test(src);
}

/** Scale a CSS length (e.g. "50vw", "calc(25vw - 40px)") by a cover factor. */
export function scaleSize(len: string, factor: number): string {
  if (factor === 1) return len;
  const inner = len.startsWith("calc(") ? len.slice(5, -1) : len;
  return `calc((${inner}) * ${factor})`;
}
