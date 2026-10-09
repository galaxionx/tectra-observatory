// src/components/ui/coverflow-carousel.tsx
"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const useIsoLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export interface CoverflowSlide {
  src: string;
  alt: string;
  badge?: string;
  badgeColor?: string;
  title?: string;
  subtitle?: string;
  meta?: { label: string; value: string }[];
}

export interface CoverflowCarouselProps {
  slides: CoverflowSlide[];
  rotate?: number;
  depth?: number;
  perspective?: number;
  falloff?: number;
  fade?: number;
  cardWidth?: string;
  gap?: number;
  loop?: boolean;
  showCaption?: boolean;
  showPagination?: boolean;
  showNavigation?: boolean;
  label?: string;
  className?: string;
  cardClassName?: string;
}

export function CoverflowCarousel({
  slides,
  rotate = 38,
  depth = 0.55,
  perspective = 2.8,
  falloff = 0.58,
  fade = 0.12,
  cardWidth = "clamp(260px, 28vw, 360px)",
  gap = 0.08,
  loop = true,
  showCaption = true,
  showPagination = true,
  showNavigation = true,
  label = "TECTRA Capabilities Carousel",
  className,
  cardClassName,
}: CoverflowCarouselProps) {
  const count = slides.length;

  const frameRef = React.useRef<HTMLDivElement>(null);
  const cardRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const posRef = React.useRef(0);
  const targetRef = React.useRef(0);
  const widthRef = React.useRef(0);
  const rafRef = React.useRef<number | null>(null);
  const dragRef = React.useRef<{
    id: number;
    x: number;
    pos: number;
    v: number;
    t: number;
  } | null>(null);

  const [selected, setSelected] = React.useState(0);

  const indexAt = React.useCallback(
    (pos: number) => ((Math.round(pos) % count) + count) % count,
    [count]
  );

  const paint = React.useCallback(() => {
    const width = widthRef.current;
    if (!width) return;
    const pitch = width * (1 + gap);
    const pos = posRef.current;

    cardRefs.current.forEach((card, index) => {
      if (!card) return;

      let offset = index - pos;
      if (loop) {
        offset = ((offset % count) + count) % count;
        if (offset > count / 2) offset -= count;
      }

      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, falloff);
      const tilt = Math.min(rotate * ramp, 80) * Math.sign(offset);

      card.style.transform =
        `translateX(calc(-50% + ${offset * pitch}px)) ` +
        `translateZ(${-depth * width * ramp}px) rotateY(${-tilt}deg)`;

      const edge = loop ? Math.min(1, Math.max(0, count / 2 - distance)) : 1;
      card.style.opacity = String(Math.max(0, 1 - fade * distance) * edge);
      card.style.zIndex = String(100 - Math.round(distance));
    });
  }, [count, depth, fade, falloff, gap, loop, rotate]);

  const settle = React.useCallback(
    (target: number) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      targetRef.current = target;
      setSelected(indexAt(target));

      const step = () => {
        const remaining = target - posRef.current;
        if (Math.abs(remaining) < 0.0004) {
          posRef.current = target;
          paint();
          rafRef.current = null;
          return;
        }
        posRef.current += remaining * 0.16;
        paint();
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [indexAt, paint]
  );

  const clamp = React.useCallback(
    (pos: number) => (loop ? pos : Math.max(0, Math.min(count - 1, pos))),
    [count, loop]
  );

  const goTo = React.useCallback(
    (index: number) => {
      const target = loop
        ? index + Math.round((targetRef.current - index) / count) * count
        : index;
      settle(clamp(target));
    },
    [clamp, count, loop, settle]
  );

  const nudge = React.useCallback(
    (by: number) => settle(clamp(Math.round(targetRef.current) + by)),
    [clamp, settle]
  );

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    targetRef.current = posRef.current;
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      pos: posRef.current,
      v: 0,
      t: performance.now(),
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;

    const pitch = widthRef.current * (1 + gap);
    if (!pitch) return;

    const now = performance.now();
    const previous = posRef.current;
    posRef.current = clamp(drag.pos - (event.clientX - drag.x) / pitch);
    drag.v = ((posRef.current - previous) / Math.max(now - drag.t, 1)) * 1000;
    drag.t = now;

    const index = indexAt(posRef.current);
    if (index !== selected) setSelected(index);
    paint();
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    const carried = Math.max(-2, Math.min(2, drag.v * 0.18));
    settle(clamp(Math.round(posRef.current + carried)));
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
  }, [paint]);

  React.useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  const active = slides[selected];

  return (
    <div
      className={cn("w-full select-none", className)}
      style={{ ["--cf-card" as string]: cardWidth }}
      role="region"
      aria-label={label}
    >
      <div className="relative">
        <div
          ref={frameRef}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              nudge(-1);
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              nudge(1);
            }
          }}
          className="cursor-grab overflow-hidden py-6 outline-none ring-0 focus:outline-none active:cursor-grabbing [mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]"
          style={{
            perspective: `calc(var(--cf-card) * ${perspective})`,
            touchAction: "pan-y",
          }}
        >
          <div
            className="relative"
            style={{
              height: "var(--cf-card)",
              transformStyle: "preserve-3d",
            }}
          >
            {slides.map((slide, index) => {
              const isSelected = index === selected;
              return (
                <div
                  key={index}
                  ref={(node) => {
                    cardRefs.current[index] = node;
                  }}
                  onClick={() => goTo(index)}
                  className={cn(
                    "absolute left-1/2 top-0 aspect-square overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/80 shadow-[0_16px_40px_rgba(0,0,0,0.85)] will-change-transform cursor-pointer transition-colors duration-300",
                    isSelected ? "border-[#00F0FF]/50 shadow-[0_0_30px_rgba(0,240,255,0.18)]" : "hover:border-white/25",
                    cardClassName
                  )}
                  style={{ width: "var(--cf-card)" }}
                >
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    draggable={false}
                    className="h-full w-full select-none object-cover filter brightness-90 contrast-110"
                  />
                  {/* Glass Gradient Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30 pointer-events-none" />

                  {/* Minimal Title Preview on the Card Face */}
                  <div className="absolute bottom-3.5 inset-x-3.5 pointer-events-none">
                    <p className="text-sm font-semibold text-white tracking-tight drop-shadow-md">
                      {slide.title}
                    </p>
                    <p className="text-[10px] font-mono text-zinc-300 drop-shadow">
                      {slide.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating Glass Navigation Arrows */}
        {showNavigation && (
          <>
            <button
              type="button"
              aria-label="Previous capability"
              onClick={() => nudge(-1)}
              className="absolute left-2 sm:left-6 top-1/2 z-[150] -translate-y-1/2 rounded-full border border-white/10 bg-zinc-950/80 p-2.5 text-zinc-300 backdrop-blur-md shadow-xl transition hover:border-[#00F0FF]/40 hover:text-white hover:bg-zinc-900 cursor-pointer"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Next capability"
              onClick={() => nudge(1)}
              className="absolute right-2 sm:right-6 top-1/2 z-[150] -translate-y-1/2 rounded-full border border-white/10 bg-zinc-950/80 p-2.5 text-zinc-300 backdrop-blur-md shadow-xl transition hover:border-[#00F0FF]/40 hover:text-white hover:bg-zinc-900 cursor-pointer"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
      </div>

      {/* Synchronized Telemetry Caption & Metadata Strip */}
      {showCaption && active?.title && (
        <div
          key={selected}
          className="mt-6 flex flex-col items-center px-4 duration-300 animate-in fade-in"
        >
          {/* Header & Subtitle */}
          <div className="text-center space-y-1.5 max-w-2xl">
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white font-sans">
              {active.title}
            </h3>
            {active.subtitle && (
              <p className="text-xs sm:text-sm font-mono text-[#00F0FF] font-medium tracking-wide">
                {active.subtitle}
              </p>
            )}
            <p className="text-xs sm:text-[13px] text-zinc-300 font-light leading-relaxed pt-2 max-w-xl mx-auto">
              {active.alt}
            </p>
          </div>

          {/* High-Contrast Engineered Telemetry Spec Matrix */}
          {active.meta && active.meta.length > 0 && (
            <div className="mt-6 w-full max-w-xl rounded-xl border border-white/10 bg-zinc-950/90 backdrop-blur-md shadow-2xl overflow-hidden">
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
                {active.meta.map((row) => (
                  <div key={row.label} className="p-3.5 space-y-1 bg-black/30">
                    <dt className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-medium">
                      {row.label}
                    </dt>
                    <dd className="text-xs font-mono font-bold text-white tracking-tight">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination Bullets */}
      {showPagination && (
        <div className="mt-6 flex items-center justify-center gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === selected}
              onClick={() => goTo(index)}
              className={cn(
                "h-1.5 rounded-full transition-all cursor-pointer",
                index === selected
                  ? "w-6 bg-[#00F0FF] shadow-[0_0_8px_rgba(0,240,255,0.6)]"
                  : "w-1.5 bg-white/20 hover:bg-white/40"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}