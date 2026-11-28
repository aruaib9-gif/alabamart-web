"use client";

import * as React from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { Banner } from "@/types/domain";

const SLIDE_MS = 6000;

/**
 * Banners are uploaded at whatever size the seller or admin had, so cropping
 * them to the slot cuts off text. Instead the whole banner is fitted inside
 * the slot, and a blurred, enlarged copy of the same image fills the space
 * around it — so any shape fits without bars or lost edges.
 */
function BannerImage({
  banner,
  alt,
  priority,
  onRatio,
}: {
  banner: Banner;
  alt: string;
  priority: boolean;
  /** Reports the loaded image's width ÷ height so the slot can adapt. */
  onRatio: (ratio: number) => void;
}) {
  const mobile = banner.img_mob || banner.img_desk;
  return (
    <>
      {/* Backdrop: decorative, so it is hidden from assistive tech. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Same `sizes` as the banner, so the browser downloads one file for both. */}
        <picture className="absolute inset-0">
          <source media="(min-width: 640px)" srcSet={banner.img_desk} />
          <Image
            src={mobile}
            alt=""
            fill
            priority={priority}
            sizes="100vw"
            className="scale-110 object-cover opacity-80 blur-2xl saturate-150"
          />
        </picture>
      </div>
      {/* The API ships separate desktop and mobile versions; let the browser pick. */}
      <picture className="absolute inset-0">
        <source media="(min-width: 640px)" srcSet={banner.img_desk} />
        <Image
          src={mobile}
          alt={alt}
          fill
          priority={priority}
          sizes="100vw"
          className="object-contain"
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth && img.naturalHeight)
              onRatio(img.naturalWidth / img.naturalHeight);
          }}
        />
      </picture>
    </>
  );
}

export function HeroCarousel({ banners }: { banners: Banner[] }) {
  const [emblaRef, embla] = useEmblaCarousel({ loop: true, align: "start" });
  const [selected, setSelected] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const isDesktop = useMediaQuery("(min-width: 640px)");

  // Natural shape of each loaded banner at the current breakpoint (desktop
  // and mobile images differ), keyed by banner id.
  const [ratios, setRatios] = React.useState<Record<string, number>>({});
  React.useEffect(() => setRatios({}), [isDesktop]);
  const recordRatio = React.useCallback(
    (key: string, r: number) =>
      setRatios((prev) => (prev[key] === r ? prev : { ...prev, [key]: r })),
    [],
  );

  /**
   * One shared slot shape so slides never change height: the tallest banner
   * decides it, clamped to a sensible band. Within the band a banner fills
   * the slot exactly; outside it, the blurred backdrop covers the difference.
   */
  const slotRatio = React.useMemo(() => {
    const known = Object.values(ratios);
    if (known.length === 0) return undefined;
    // Wide enough to take the strip-shaped banners in use (≈8:1) edge to
    // edge; a squarer banner is capped so the hero never dominates the page.
    const [lo, hi] = isDesktop ? [2.5, 10] : [16 / 9, 6];
    return Math.min(hi, Math.max(lo, Math.min(...known)));
  }, [ratios, isDesktop]);

  React.useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    embla.on("select", onSelect);
    onSelect();
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla]);

  // Autoplay, held while the viewer is hovering, focused inside, or has
  // pressed pause. Paused by the browser when the tab is hidden, which is fine.
  React.useEffect(() => {
    if (!embla || banners.length < 2 || paused) return;
    const id = window.setInterval(() => embla.scrollNext(), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [embla, banners.length, paused]);

  if (banners.length === 0) {
    return (
      <div className="relative aspect-[1200/400] overflow-hidden rounded-2xl bg-surface-sunken ring-1 ring-line">
        <Image
          src="/images/banner-fallback.svg"
          alt="Alaba Marketplace"
          fill
          priority
          className="object-cover"
        />
      </div>
    );
  }

  const multiple = banners.length > 1;

  return (
    <div
      className="group/hero relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-2xl shadow-(--shadow-raised) ring-1 ring-black/5">
        <div ref={emblaRef} className="overflow-hidden">
          <div className="flex">
            {banners.map((banner, i) => (
              <div
                key={banner.id}
                className="relative min-w-0 flex-[0_0_100%]"
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${banners.length}`}
              >
                {/* Default shapes match the banners in use, so first paint barely shifts. */}
                <div
                  className="relative aspect-[390/106] overflow-hidden bg-surface-sunken sm:aspect-[1920/230]"
                  style={slotRatio ? { aspectRatio: String(slotRatio) } : undefined}
                >
                  <BannerImage
                    banner={banner}
                    alt={banner.title || `Promotion ${i + 1}`}
                    priority={i === 0}
                    onRatio={(r) => recordRatio(String(banner.id), r)}
                  />
                  {banner.title && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/75 to-transparent p-4 sm:p-6">
                      <p className="text-base font-bold text-white sm:text-2xl">{banner.title}</p>
                      {banner.description && (
                        <p className="mt-1 line-clamp-2 max-w-xl text-xs text-white/85 sm:text-sm">
                          {banner.description}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {multiple && (
          <>
            <button
              type="button"
              onClick={() => embla?.scrollPrev()}
              aria-label="Previous slide"
              className="absolute top-1/2 left-3 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-ink-800 opacity-0 shadow-(--shadow-raised) backdrop-blur transition duration-200 group-hover/hero:opacity-100 hover:scale-105 hover:bg-white focus-visible:opacity-100 sm:grid"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => embla?.scrollNext()}
              aria-label="Next slide"
              className="absolute top-1/2 right-3 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-ink-800 opacity-0 shadow-(--shadow-raised) backdrop-blur transition duration-200 group-hover/hero:opacity-100 hover:scale-105 hover:bg-white focus-visible:opacity-100 sm:grid"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
      </div>

      {multiple && (
        <div className="mt-3 flex items-center justify-center gap-3">
          {/* Progress segments: the active one fills over the slide's lifetime. */}
          <div className="flex items-center gap-1.5">
            {banners.map((banner, i) => (
              <button
                key={banner.id}
                type="button"
                onClick={() => embla?.scrollTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === selected}
                className="group/dot py-1.5"
              >
                <span
                  className={cn(
                    "block h-1.5 overflow-hidden rounded-full transition-all duration-300",
                    i === selected
                      ? "w-10 bg-brand-500/25"
                      : "w-1.5 bg-ink-300 group-hover/dot:bg-ink-400",
                  )}
                >
                  {i === selected && (
                    <span
                      key={`${selected}-${paused}`}
                      className={cn(
                        "block h-full origin-left rounded-full bg-brand-500",
                        paused
                          ? "w-full opacity-60"
                          : "w-full [animation:hero-progress_6000ms_linear_forwards]",
                      )}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
            className="grid size-6 place-items-center rounded-full text-fg-muted transition-colors hover:bg-surface-sunken hover:text-fg"
          >
            {paused ? <Play className="size-3" /> : <Pause className="size-3" />}
          </button>
        </div>
      )}
    </div>
  );
}
