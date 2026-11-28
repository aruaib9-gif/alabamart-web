"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = React.useState(0);
  const [zoomed, setZoomed] = React.useState(false);
  const safeImages = images.length > 0 ? images : ["/images/product-placeholder.svg"];
  const current = safeImages[Math.min(active, safeImages.length - 1)];

  const step = (dir: -1 | 1) =>
    setActive((i) => (i + dir + safeImages.length) % safeImages.length);

  return (
    <div className="flex flex-col gap-3 lg:flex-row-reverse lg:gap-4">
      <div className="relative flex-1 overflow-hidden rounded-lg border border-line bg-white">
        <div
          className={cn("relative aspect-square", zoomed && "cursor-zoom-out")}
          onClick={() => setZoomed((z) => !z)}
        >
          <Image
            src={current}
            alt={alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 45vw"
            className={cn(
              "object-contain p-4 transition-transform duration-300 ease-(--ease-out-soft)",
              zoomed ? "scale-150" : "cursor-zoom-in",
            )}
          />
        </div>

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous image"
              className="absolute left-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink-700 shadow-(--shadow-card) hover:bg-white"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next image"
              className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink-700 shadow-(--shadow-card) hover:bg-white"
            >
              <ChevronRight className="size-4" />
            </button>
            <span className="absolute bottom-2 right-2 rounded-full bg-ink-950/60 px-2 py-0.5 text-2xs text-white">
              {active + 1} / {safeImages.length}
            </span>
          </>
        )}
      </div>

      {safeImages.length > 1 && (
        <ul className="scrollbar-none flex gap-2 overflow-x-auto lg:w-16 lg:flex-col lg:overflow-y-auto">
          {safeImages.map((src, i) => (
            <li key={`${src}-${i}`} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`View image ${i + 1}`}
                aria-current={i === active}
                className={cn(
                  "relative block size-16 overflow-hidden rounded-md border-2 bg-white",
                  i === active ? "border-brand-500" : "border-line hover:border-line-strong",
                )}
              >
                <Image src={src} alt="" fill sizes="64px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
