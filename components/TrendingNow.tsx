"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ProductCard from "./ProductCard";
import { Product } from "@/lib/products";

// "Trending now" banner + auto-advancing carousel (pauses on hover, focus and touch; off for reduced motion).
export default function TrendingNow({ items }: { items: Product[] }) {
  const r = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const step = () => { const el = r.current; if (!el) return 0; const card = el.firstElementChild as HTMLElement | null; return card ? card.offsetWidth + 20 : el.clientWidth * 0.8; };
  const go = (d: number) => {
    const el = r.current; if (!el) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    if (d > 0 && atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
    else if (d < 0 && el.scrollLeft <= 4) el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    else el.scrollBy({ left: d * step(), behavior: "smooth" });
  };
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => go(1), 3800);
    return () => clearInterval(t);
  }, [paused]);
  const btn = "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-gold bg-plum text-2xl text-gold shadow md:grid";
  return (
    <section className="mt-16 bg-plum text-mist" aria-label="Trending now">
      <div className="rule-gold" />
      <div className="mx-auto max-w-6xl px-5 pb-12 pt-10">
        <div className="mb-7 flex items-end justify-between gap-6">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.25em] text-gold"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M12 2c.5 3.2-1.2 4.6-2.7 6.3C7.7 10.100 6.500 11.700 6.500 14a5.500 5.500 0 0 0 11 0c0-2.100-.9-3.500-1.900-4.800-.3 1.100-.9 1.900-1.800 2.300.5-3.300-.3-6.800-1.800-9.500z" /></svg>Trending now</p>
            <h2 className="mt-2 text-4xl md:text-5xl">What everyone is wearing</h2>
          </div>
          <Link href="/shop" className="shrink-0 pb-1 text-sm underline underline-offset-4 hover:text-gold">Shop all</Link>
        </div>
        <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} onTouchStart={() => setPaused(true)}>
          <button aria-label="Previous" onClick={() => go(-1)} className={`${btn} -left-4`}>‹</button>
          <div ref={r} className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 [scrollbar-width:none]">
            {items.map((p, i) => (
              <div key={p.slug} className="relative w-60 shrink-0 snap-start rounded-lg bg-mist p-3 text-ink md:w-64">
                <span className="absolute left-5 top-5 z-10 grid h-8 w-8 place-items-center rounded-full bg-plum text-sm font-semibold text-gold" aria-label={`Number ${i + 1} trending`}>{i + 1}</span>
                <ProductCard p={p} showAdd />
              </div>
            ))}
          </div>
          <button aria-label="Next" onClick={() => go(1)} className={`${btn} -right-4`}>›</button>
        </div>
      </div>
    </section>
  );
}
