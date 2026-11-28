"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useUiStore } from "@/store/ui-store";
import { Section } from "@/components/ui/section";
import { formatPrice } from "@/lib/utils";
import { imageSrc } from "@/lib/utils/product";

/** Records this product as viewed, then shows the rest of the history. */
export function RecentlyViewed({
  current,
}: {
  current?: { pid: string; slug: string; title: string; image: string; price: number };
}) {
  const recent = useUiStore((s) => s.recentlyViewed);
  const recordView = useUiStore((s) => s.recordView);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (current) recordView(current);
  }, [current, recordView]);

  const items = recent.filter((r) => r.pid !== current?.pid).slice(0, 10);
  if (!mounted || items.length === 0) return null;

  return (
    <Section title="Recently viewed">
      <ul className="scrollbar-none flex gap-3 overflow-x-auto">
        {items.map((item) => (
          <li key={item.pid} className="w-32 shrink-0 sm:w-36">
            <Link href={`/product/${item.slug}-p-${item.pid}`} className="group block">
              <span className="relative block aspect-square overflow-hidden rounded-md border border-line bg-white">
                <Image
                  src={imageSrc(item.image)}
                  alt=""
                  fill
                  sizes="144px"
                  className="object-contain p-2 transition-transform group-hover:scale-105"
                />
              </span>
              <span className="mt-1.5 line-clamp-2 block text-xs text-fg group-hover:text-brand-600">
                {item.title}
              </span>
              <span className="mt-0.5 block text-sm font-bold text-fg">
                {formatPrice(item.price)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
