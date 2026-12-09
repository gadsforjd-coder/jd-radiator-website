// Scene photos (scene-*.jpg) are cropped to fill the 3:4 frame (list card +
// product gallery main frame). Default crop is centred; wide shots where the
// radiator sits off-centre get an explicit object-position (鲁总/店小二 12-09).
export const imageObjectPosition: Record<string, string> = {
  "/assets/products/jd5022/scene-1.jpg": "75% center",
};

export function isSceneImage(src: string): boolean {
  return /\/scene-\d+\.jpg$/.test(src);
}
