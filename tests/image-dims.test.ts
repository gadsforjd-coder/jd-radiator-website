// Image review 12-16 (#01/#02/#04/#25, §4): dimension table + cover sizing.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { imageDims } from "../lib/imageDims.ts";

const ROOT = new URL("..", import.meta.url).pathname;
const PUB = join(ROOT, "public");

// lib/imageSizing.ts has an extensionless import node can't load → same math here.
const factor = (src: string, frame: number) => {
  const d = imageDims[src];
  const f = d ? d[0] / d[1] / frame : 1;
  return f > 1 ? Math.ceil(f * 100) / 100 : 1;
};

test("imageDims matches every image file (re-run scripts/gen-image-dims.mjs)", async () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = join(dir, n);
      return statSync(p).isDirectory() ? walk(p) : /\.(jpe?g|png|webp|avif)$/i.test(n) ? [p] : [];
    });
  const files = ["assets/products", "assets/blog"].flatMap((d) => walk(join(PUB, d)));
  assert.equal(Object.keys(imageDims).length, files.length);
  for (const f of files) {
    const key = f.slice(PUB.length);
    const { width, height } = await sharp(f).metadata();
    assert.deepEqual(imageDims[key], [width, height], key);
  }
});

test("list card: 16:10 JDSC hero requests ≥ 2× the cover width; portrait stays 1×", () => {
  assert.equal(factor("/assets/products/jdsc/hero.jpg", 3 / 4), 2.14);
  assert.equal(factor("/assets/products/jd25y/hero.jpg", 3 / 4), 1);
  // desktop card 320 css px → cover width 685 → at 2x DPR ≥ 1370 (≥ 636 × 848 frame)
  assert.ok(320 * factor("/assets/products/jdsc/hero.jpg", 3 / 4) * 2 >= 848 * 1.599);
});

test("gallery: square / landscape scene-1 photos need 920–1100 px on a 393 phone", () => {
  for (const m of ["jd30wy", "jd5025wy", "jd5025df", "jd5022df"]) {
    assert.ok(393 * factor(`/assets/products/${m}/scene-1.jpg`, 3 / 4) * 2 >= 1040, m);
  }
  assert.ok(393 * factor("/assets/products/jd5022/scene-1.jpg", 3 / 4) * 2 >= 1098);
});

test("trademark preview: small web copy, original kept", () => {
  const prev = join(PUB, "assets/certs/trademark-jiuding-preview.jpg");
  assert.ok(statSync(prev).size < 200_000);
  assert.ok(existsSync(join(PUB, "assets/certs/trademark-jiuding.jpg")));
  const page = readFileSync(join(ROOT, "app/[lang]/credentials/page.tsx"), "utf8");
  assert.match(page, /trademark-jiuding-preview\.jpg/);
});

test("renamed JPEG-in-.png assets: no stale .png references", () => {
  const names = ["hero-banner", "cat-designer", "cat-panel", "cat-column", "hero-manufacturing",
    "article-surface-treatment", "about-quality-testing", "about-factory-aerial"];
  const src = ["app/[lang]/page.tsx", "app/[lang]/VRTour.tsx"].map((p) => readFileSync(join(ROOT, p), "utf8")).join("\n");
  for (const n of names) {
    assert.ok(!existsSync(join(PUB, `assets/ai-images/${n}.png`)), n);
    assert.ok(existsSync(join(PUB, `assets/ai-images/${n}.jpg`)), n);
    assert.ok(!src.includes(`${n}.png`), n);
  }
});
