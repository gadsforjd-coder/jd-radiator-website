"use client";

import Image from "next/image";
import { useState } from "react";
import { imageObjectPosition, isSceneImage, scaleSize } from "@/lib/imagePosition";
import type { GalleryCoverFactors } from "@/lib/imageSizing";

export default function ProductGallery({
  images,
  model,
  whiteBg = false,
  photoAlt = "{model} product photo",
  viewAlt = "{model} view {n}",
  coverFactors,
}: {
  images: string[];
  model: string;
  whiteBg?: boolean;
  photoAlt?: string;
  viewAlt?: string;
  // From galleryCoverFactors() on the server: how much wider than the frame a
  // cover-filled image is drawn, so `sizes` asks for enough pixels (a square
  // scene photo in the 3:4 frame needs 4/3 × the frame width).
  coverFactors?: GalleryCoverFactors;
}) {
  const [selected, setSelected] = useState(0);
  const mainFactor = coverFactors?.main[images[selected]] ?? 1;

  return (
    <div>
      <div className={`relative aspect-[3/4] ${whiteBg ? "bg-white" : "bg-gray-50"} rounded-lg overflow-hidden`}>
        <Image
          src={images[selected]}
          alt={photoAlt.replace("{model}", model)}
          fill
          className={isSceneImage(images[selected]) ? "object-cover" : "object-contain"}
          style={{ objectPosition: imageObjectPosition[images[selected]] }}
          sizes={`(max-width: 1024px) ${scaleSize("100vw", mainFactor)}, ${scaleSize("50vw", mainFactor)}`}
          priority={selected === 0}
        />
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 mt-3 overflow-x-auto pb-2">
          {images.map((src, i) => (
            <button
              key={src}
              onClick={() => setSelected(i)}
              className={`relative w-16 h-16 flex-shrink-0 rounded border-2 overflow-hidden transition-colors ${
                i === selected ? "border-[var(--jd-red)]" : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <Image src={src} alt={viewAlt.replace("{model}", model).replace("{n}", String(i + 1))} fill className="object-cover" style={{ objectPosition: imageObjectPosition[src] }} sizes={scaleSize("64px", coverFactors?.thumb[src] ?? 1)} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
