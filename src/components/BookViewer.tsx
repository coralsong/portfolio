"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SanityImage } from "@/sanity/types";

/*
  Simple book viewer: click the right half to go forward, the left half to go back
  (arrow keys work too). No page-turn animation.

  Wide screens show spreads like a printed book: the cover alone on the right, then
  2–3, 4–5 …, and a final odd page alone on the left. Narrow screens show one page.
  Uploaded images that are wider than tall are treated as ready-made spreads and split
  into their left and right pages.
*/

type Page = { src: string; lqip?: string; half?: "left" | "right"; n: number };

const src = (url: string, w: number) => `${url}?w=${w}&auto=format&q=82`;

function useIsWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

export function BookViewer({ images, title, start = 0 }: { images: SanityImage[]; title: string; start?: number }) {
  const wide = useIsWide();

  // flatten uploads into single pages (splitting any ready-made spreads)
  const { pages, ratio } = useMemo(() => {
    const out: Page[] = [];
    let ratio = 0;
    for (const img of images) {
      const a = img.asset;
      if (!a?.url) continue;
      const d = a.metadata?.dimensions;
      const isSpread = d ? d.width / d.height > 1 : false;
      if (isSpread) {
        out.push({ src: src(a.url, 2800), lqip: a.metadata?.lqip, half: "left", n: out.length + 1 });
        out.push({ src: src(a.url, 2800), lqip: a.metadata?.lqip, half: "right", n: out.length + 1 });
        if (!ratio && d) ratio = d.width / 2 / d.height;
      } else {
        out.push({ src: src(a.url, 1400), lqip: a.metadata?.lqip, n: out.length + 1 });
        if (!ratio && d) ratio = d.width / d.height;
      }
    }
    return { pages: out, ratio: ratio || 0.75 };
  }, [images]);

  // group pages into what's on screen at once
  const views = useMemo(() => {
    if (!wide) return pages.map((p) => [p]);
    const v: (Page | null)[][] = [];
    if (pages.length) v.push([null, pages[0]]); // cover on the right
    for (let i = 1; i < pages.length; i += 2) v.push([pages[i], pages[i + 1] ?? null]);
    return v;
  }, [pages, wide]);

  const [view, setView] = useState(start);
  const last = views.length - 1;
  const at = Math.min(view, last);

  // keep the same page in view when switching between spread and single-page layouts
  const [prevWide, setPrevWide] = useState(wide);
  if (prevWide !== wide) {
    setPrevWide(wide);
    setView(wide ? Math.ceil(view / 2) : Math.max(0, view * 2 - 1));
  }

  const go = useCallback((d: number) => setView((v) => Math.max(0, Math.min(last, v + d))), [last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // preload the neighbouring views so turning feels instant
  useEffect(() => {
    for (const d of [1, 2, -1]) {
      views[at + d]?.forEach((p) => {
        if (p) new Image().src = p.src;
      });
    }
  }, [at, views]);

  if (!pages.length) return null;

  const current = views[at];
  const shown = current.filter(Boolean) as Page[];
  const label =
    shown.length === 2 ? `Pages ${shown[0].n}–${shown[1].n} of ${pages.length}` : `Page ${shown[0].n} of ${pages.length}`;
  const cols = current.length;

  return (
    <div className="mx-auto select-none" style={{ width: `min(100%, calc(78dvh * ${ratio * cols}))` }}>
      <div className="relative flex w-full" style={{ aspectRatio: `${ratio * cols}` }}>
        {current.map((p, i) => (
          <div key={p ? `${p.n}` : `blank-${i}`} className="relative h-full flex-1 overflow-hidden">
            {p && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.src}
                  alt={`${title}, page ${p.n}`}
                  draggable={false}
                  className="absolute inset-y-0 h-full max-w-none object-cover"
                  style={{
                    width: p.half ? "200%" : "100%",
                    left: p.half === "right" ? "-100%" : 0,
                    backgroundImage: p.lqip ? `url(${p.lqip})` : undefined,
                    backgroundSize: "cover",
                  }}
                />
                {/* page edge + a soft shadow along the spine */}
                <div
                  className="pointer-events-none absolute inset-0 ring-1 ring-black/10 ring-inset"
                  style={{
                    background:
                      cols === 2
                        ? `linear-gradient(to ${i === 0 ? "left" : "right"}, rgba(0,0,0,0.07), rgba(0,0,0,0) 6%)`
                        : undefined,
                  }}
                />
              </>
            )}
          </div>
        ))}
        {/* click zones: left half back, right half forward */}
        <button
          type="button"
          aria-label="Previous page"
          disabled={at === 0}
          onClick={() => go(-1)}
          className="absolute inset-y-0 left-0 w-1/2 cursor-w-resize disabled:cursor-default"
        />
        <button
          type="button"
          aria-label="Next page"
          disabled={at === last}
          onClick={() => go(1)}
          className="absolute inset-y-0 right-0 w-1/2 cursor-e-resize disabled:cursor-default"
        />
      </div>
      <div className="mt-3 flex items-baseline justify-between text-muted">
        <button type="button" onClick={() => go(-1)} disabled={at === 0} className="hover:underline underline-offset-2 disabled:opacity-30">
          ← Previous
        </button>
        <span aria-live="polite">{label}</span>
        <button type="button" onClick={() => go(1)} disabled={at === last} className="hover:underline underline-offset-2 disabled:opacity-30">
          Next →
        </button>
      </div>
    </div>
  );
}
