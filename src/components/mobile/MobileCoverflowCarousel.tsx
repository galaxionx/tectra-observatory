"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface MobileCapabilitySlide {
  src: string;
  alt: string;
  badge: string;
  badgeColor: string;
  title: string;
  subtitle: string;
  meta: { label: string; value: string }[];
}

interface MobileCoverflowCarouselProps {
  slides: MobileCapabilitySlide[];
}

const ROTATE_DEG = 40;
const DEPTH = 0.58;
const PERSPECTIVE = 2.6;
const FALLOFF = 0.6;
const FADE = 0.22;
const GAP = 0.08;

export default function MobileCoverflowCarousel({
  slides,
}: MobileCoverflowCarouselProps) {
  const count = slides.length;
  const frameRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const posRef = useRef(0);
  const targetRef = useRef(0);
  const widthRef = useRef(236);
  const rafRef = useRef<number | null>(null);
  const dragRef = useRef<{
    id: number;
    x: number;
    pos: number;
    v: number;
    t: number;
  } | null>(null);

  const [selected, setSelected] = useState(0);
  const [cardSize, setCardSize] = useState(220);

  useIsoLayoutEffect(() => {
    const computeSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fitScale = Math.min(Math.max(Math.min(vw / 412, vh / 924) * 1.03, 0.72), 1.075);
      const next = Math.round(240 * fitScale);
      widthRef.current = next;
      setCardSize(next);
    };

    computeSize();
    window.addEventListener("resize", computeSize, { passive: true });
    window.visualViewport?.addEventListener("resize", computeSize);
    return () => {
      window.removeEventListener("resize", computeSize);
      window.visualViewport?.removeEventListener("resize", computeSize);
    };
  }, []);

  const indexAt = useCallback(
    (pos: number) => ((Math.round(pos) % count) + count) % count,
    [count]
  );

  const paint = useCallback(() => {
    const width = widthRef.current;
    if (!width) return;
    const pitch = width * (1 + GAP);
    const pos = posRef.current;

    cardRefs.current.forEach((card, index) => {
      if (!card) return;
      let offset = index - pos;
      offset = ((offset % count) + count) % count;
      if (offset > count / 2) offset -= count;

      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, FALLOFF);
      const tilt = Math.min(ROTATE_DEG * ramp, 78) * Math.sign(offset);

      card.style.transform =
        `translateX(calc(-50% + ${offset * pitch}px)) ` +
        `translateZ(${-DEPTH * width * ramp}px) rotateY(${-tilt}deg)`;

      const edge = Math.min(1, Math.max(0, count / 2 - distance));
      card.style.opacity = String(Math.max(0, 1 - FADE * distance) * edge);
      card.style.zIndex = String(100 - Math.round(distance));
    });
  }, [count]);

  const settle = useCallback(
    (target: number) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      targetRef.current = target;
      setSelected(indexAt(target));

      const step = () => {
        const remaining = target - posRef.current;
        if (Math.abs(remaining) < 0.0005) {
          posRef.current = target;
          paint();
          rafRef.current = null;
          return;
        }
        posRef.current += remaining * 0.17;
        paint();
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [indexAt, paint]
  );

  const goTo = useCallback(
    (index: number) => {
      const target = index + Math.round((targetRef.current - index) / count) * count;
      settle(target);
    },
    [count, settle]
  );

  const nudge = useCallback(
    (by: number) => settle(Math.round(targetRef.current) + by),
    [settle]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    targetRef.current = posRef.current;
    dragRef.current = {
      id: e.pointerId,
      x: e.clientX,
      pos: posRef.current,
      v: 0,
      t: performance.now(),
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const pitch = widthRef.current * (1 + GAP);
    if (!pitch) return;

    const now = performance.now();
    const prev = posRef.current;
    posRef.current = drag.pos - (e.clientX - drag.x) / pitch;
    drag.v = ((posRef.current - prev) / Math.max(now - drag.t, 1)) * 1000;
    drag.t = now;

    const idx = indexAt(posRef.current);
    if (idx !== selected) setSelected(idx);
    paint();
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    const carried = Math.max(-1.5, Math.min(1.5, drag.v * 0.16));
    settle(Math.round(posRef.current + carried));
  };

  useIsoLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const measure = () => {
      const card = cardRefs.current[0];
      if (!card) return;
      widthRef.current = card.offsetWidth;
      paint();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [paint, cardSize]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const active = slides[selected];

  return (
    <div className="w-full select-none">
      {/* 3D Touch-Swipeable Stage */}
      <div className="relative">
        <div
          ref={frameRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="overflow-hidden py-3 cursor-grab active:cursor-grabbing"
          style={{
            perspective: `${Math.round(cardSize * PERSPECTIVE)}px`,
            touchAction: "pan-y",
            maskImage:
              "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
          }}
        >
          <div
            className="relative"
            style={{ height: `${cardSize + 24}px`, transformStyle: "preserve-3d" }}
          >
            {slides.map((slide, index) => {
              const isSelected = index === selected;
              return (
                <div
                  key={slide.title}
                  ref={(node) => {
                    cardRefs.current[index] = node;
                  }}
                  onClick={() => goTo(index)}
                  style={{ width: `${cardSize}px`, height: `${cardSize}px` }}
                  className={`absolute left-1/2 top-3 overflow-hidden rounded-2xl border bg-zinc-950/90 will-change-transform transition-colors duration-300 ${
                    isSelected ? "border-[#00F0FF]/55" : "border-white/10"
                  }`}
                >
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    draggable={false}
                    className="h-full w-full object-cover select-none brightness-90 contrast-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30 pointer-events-none" />
                  <div className="absolute bottom-3 inset-x-3 pointer-events-none">
                    <p className="text-sm font-semibold text-white tracking-tight leading-snug">
                      {slide.title}
                    </p>
                    <p className="text-[0.625rem] font-mono text-zinc-300 truncate mt-0.5">
                      {slide.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chevron Buttons */}
        <button
          type="button"
          aria-label="Previous capability"
          onClick={() => nudge(-1)}
          className="absolute left-2.5 top-1/2 z-[150] -translate-y-1/2 rounded-full border border-white/15 bg-zinc-950/85 p-2 text-zinc-200 backdrop-blur-md active:bg-zinc-800"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Next capability"
          onClick={() => nudge(1)}
          className="absolute right-2.5 top-1/2 z-[150] -translate-y-1/2 rounded-full border border-white/15 bg-zinc-950/85 p-2 text-zinc-200 backdrop-blur-md active:bg-zinc-800"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Pagination Dots */}
      <div className="mt-1 flex items-center justify-center gap-1.5">
        {slides.map((slide, index) => (
          <button
            key={slide.title}
            type="button"
            aria-label={`View ${slide.title}`}
            aria-current={index === selected}
            onClick={() => goTo(index)}
            className={`h-1.5 rounded-full transition-all ${
              index === selected ? "w-6 bg-[#00F0FF]" : "w-1.5 bg-white/20"
            }`}
          />
        ))}
      </div>

      {/* Synchronized Active Capability Spec Card */}
      {active && (
        <section className="mx-4 mt-3 rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-md p-3.5 space-y-2.5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white tracking-tight">
              {active.title}
            </h2>
            <p className="text-[0.6875rem] font-mono text-[#00F0FF]">
              {active.subtitle}
            </p>
            <p className="text-xs text-zinc-300 font-light leading-relaxed pt-1">
              {active.alt}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {active.meta.map((row) => (
              <div
                key={row.label}
                className="rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 space-y-0.5"
              >
                <div className="text-[0.59375rem] font-mono uppercase tracking-wider text-zinc-500">
                  {row.label}
                </div>
                <div className="text-[0.6875rem] font-mono font-semibold text-white leading-tight">
                  {row.value}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
