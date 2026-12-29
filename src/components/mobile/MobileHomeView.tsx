"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Compass, Cpu, Radio, Send, Waves } from "lucide-react";
import Starfield from "@/components/ui/Starfield";
import Globe from "@/components/ui/globe";

type InSARStage = "pass1" | "pass2" | "interferogram";
type GlobeChapter = 0 | 1 | 2 | 3;

interface Pose {
  left: number;
  top: number;
  scale: number;
}

const POSES: Pose[] = [
  { left: 50, top: 68, scale: 0.86 }, // 0: Hero — dead-center symmetrical Earth disk
  { left: 50, top: 66, scale: 1.32 }, // 1: Canopy — dead-center horizon kissing toggle
  { left: 52, top: 64, scale: 1.4 },  // 2: InSAR — tighter close-up on rainbow fringes
  { left: 72, top: 67, scale: 1.14 }, // 3: Dual AI & GNSS — lower-right diagonal sweep
  { left: 72, top: 96, scale: 1.0 },  // 4: Exit — drifts down & fades out behind pillars
];

function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const INSAR_CAPTIONS: Record<InSARStage, { lead: string; leadColor: string; text: string }> = {
  pass1: {
    lead: "Initial Baseline:",
    leadColor: "text-[#00F0FF]",
    text: "NISAR scans the exact elevation of the Kopili corridor on Day 0.",
  },
  pass2: {
    lead: "Tectonic Creep:",
    leadColor: "text-[#F59E0B]",
    text: "Over 12 days, subtle strain shifts along the Himalayan fault boundary.",
  },
  interferogram: {
    lead: "Shift Detected:",
    leadColor: "text-white",
    text: "NISAR exposes subtle ground motion as rainbow contour ripples.",
  },
};

const PILLARS = [
  {
    icon: Radio,
    accent: "#00F0FF",
    tint: "rgba(0,240,255,0.08)",
    eyebrow: "MICROWAVE WAVELENGTH λ = 24 CM",
    title: "Sub-Canopy Penetration",
    desc: "Sentinel-1C/D C-band decorrelates in dense subtropical vegetation. NISAR L-band pulses pierce Meghalaya rainforest canopy to track bedrock motion directly.",
    metricLabel: "Canopy Coherence (γ)",
    metricValue: "> 0.78 Verified",
    metricColor: "text-[#10B981]",
  },
  {
    icon: Waves,
    accent: "#FF2A36",
    tint: "rgba(255,42,54,0.08)",
    eyebrow: "PHASE GRADIENT (|∇φ|)",
    title: "Millimeter Strain InSAR",
    desc: "Interferometric phase cycles translated into calibrated spatial strain gradients, pinpointing fault locking and shear stress along the Kopili–Dauki corridor.",
    metricLabel: "Displacement Limit",
    metricValue: "±1.4 mm Precision",
    metricColor: "text-[#FF2A36]",
  },
  {
    icon: Cpu,
    accent: "#10B981",
    tint: "rgba(16,185,129,0.08)",
    eyebrow: "DUAL ONNX EXECUTION",
    title: "Deep Inversion Intelligence",
    desc: "TECTRA V6, companion V4, Continuous-Time BiGRU v4, and Native-Masked Meta-Learner v2 fuse live NCS-India · EMSC · USGS seismicity with 16 GNSS stations.",
    metricLabel: "Model Latency",
    metricValue: "1.49 ms / Frame",
    metricColor: "text-white",
  },
] as const;

export default function MobileHomeView() {
  const [activeChapter, setActiveChapter] = useState<GlobeChapter>(0);
  const [canopyMode, setCanopyMode] = useState<"optical" | "radar">("optical");
  const [insarStage, setInsarStage] = useState<InSARStage>("interferogram");

  const globeWrapRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const globeChaptersRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Array<HTMLElement | null>>([null, null, null, null, null]);
  const rafRef = useRef<number | null>(null);
  const chapterRef = useRef<GlobeChapter>(0);

  const updateScroll = useCallback(() => {
    const vh = window.innerHeight || 1;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const progress = Math.max(0, Math.min(1, scrollY / maxScroll));

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    const centers = sectionRefs.current.map((el, i) => {
      if (!el) return i * vh;
      const r = el.getBoundingClientRect();
      return r.top + r.height * 0.42;
    });

    // Anchor relative to upper-middle viewport for tight text-to-Earth rhythm
    const anchor = vh * 0.42;
    let pose: Pose = POSES[0];
    let nextChapter: GlobeChapter = 0;

    if (centers[0] >= anchor) {
      pose = POSES[0];
      nextChapter = 0;
    } else if (centers[4] <= anchor) {
      pose = POSES[4];
      nextChapter = 3;
    } else {
      for (let i = 0; i < 4; i++) {
        if (centers[i] <= anchor && centers[i + 1] >= anchor) {
          const span = Math.max(1, centers[i + 1] - centers[i]);
          const t = smoothstep((anchor - centers[i]) / span);
          pose = {
            left: lerp(POSES[i].left, POSES[i + 1].left, t),
            top: lerp(POSES[i].top, POSES[i + 1].top, t),
            scale: lerp(POSES[i].scale, POSES[i + 1].scale, t),
          };
          const rawIdx = Math.round(i + t);
          nextChapter = Math.min(3, Math.max(0, rawIdx)) as GlobeChapter;
          break;
        }
      }
    }

    let opacity = 1;
    if (globeChaptersRef.current) {
      const bottom = globeChaptersRef.current.getBoundingClientRect().bottom;
      const fadeZone = vh * 0.72;
      opacity = Math.max(0, Math.min(1, bottom / fadeZone));
    }

    if (globeWrapRef.current) {
      globeWrapRef.current.style.left = `${pose.left.toFixed(2)}%`;
      globeWrapRef.current.style.top = `${pose.top.toFixed(2)}svh`;
      globeWrapRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${pose.scale.toFixed(3)})`;
      globeWrapRef.current.style.opacity = opacity.toFixed(3);
      globeWrapRef.current.style.visibility = opacity <= 0.02 ? "hidden" : "visible";
    }

    if (nextChapter !== chapterRef.current) {
      chapterRef.current = nextChapter;
      setActiveChapter(nextChapter);
    }
  }, []);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      rafRef.current = requestAnimationFrame(() => {
        updateScroll();
        ticking = false;
      });
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [updateScroll]);

  const isRadarActive = activeChapter === 1 && canopyMode === "radar";
  const isLocked = activeChapter === 2 || activeChapter === 3 || isRadarActive;
  const activeCaption = INSAR_CAPTIONS[insarStage];

  return (
    <div className="relative bg-[#030508] text-zinc-100 overflow-x-clip">
      {/* Top Hairline Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-[2px] bg-[#192233]/40 z-30 pointer-events-none"
      >
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-gradient-to-r from-[#00F0FF] via-[#2A68FF] to-[#FF2A36] will-change-transform"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Fixed Full-Bleed Continuous Scroll-Choreographed Background Stage */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <Starfield />

        <div
          ref={globeWrapRef}
          className="absolute will-change-transform"
          style={{
            left: "50%",
            top: "68svh",
            transform: "translate3d(-50%, -50%, 0) scale(0.86)",
            opacity: 1,
          }}
        >
          <Globe
            mode={isRadarActive ? "radar" : "optical"}
            isLocked={isLocked}
            isCanopySection={activeChapter === 1}
            insarStage={activeChapter === 2 ? insarStage : undefined}
          />
        </div>
      </div>

      {/* Minimal Floating Top Header */}
      <header className="relative z-20 flex items-center justify-between px-5 pt-4">
        <img
          src="/tectra-horizontal-dark.png"
          alt="TECTRA"
          className="h-6 w-auto object-contain shrink-0 pointer-events-none"
        />

        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 tracking-wider">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#00F0FF] animate-pulse"
          />
          LIVE
        </span>
      </header>

      {/* Chapters 1–4 Wrapper (Controls Globe Exit Fade Into Chapter 5) */}
      <div ref={globeChaptersRef} className="relative z-10">
        {/* Chapter 1 — Hero */}
        <section
          ref={(el) => {
            sectionRefs.current[0] = el;
          }}
          className="min-h-[86svh] px-5 pt-14 sm:pt-16 flex flex-col items-center text-center justify-start"
        >
          <h1 className="text-[25px] sm:text-[29px] whitespace-nowrap font-semibold tracking-tight leading-tight text-white">
            Seeing through the <span className="text-[#FF2A36]">crust.</span>
          </h1>
          <p className="text-[24px] sm:text-[28px] font-light italic tracking-tight leading-tight text-zinc-200 mt-0.5">
            Dancing with the SARs.
          </p>

          <p className="text-[13px] text-zinc-400 leading-relaxed mt-3 max-w-[310px] mx-auto font-light">
            Translating NASA–ISRO NISAR L-band microwave phase into millimeter-scale fault monitoring and 7-day city shaking odds.
          </p>

          <div className="flex items-center justify-center gap-2.5 mt-5">
            <Link
              href="/workbench"
              className="rounded-full bg-white text-zinc-950 px-4.5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 active:bg-zinc-200 transition-colors whitespace-nowrap"
            >
              <span>Launch Workbench</span>
              <Send className="w-3.5 h-3.5" strokeWidth={2} />
            </Link>
            <Link
              href="/capabilities"
              className="rounded-full border border-white/15 bg-zinc-950/65 backdrop-blur-md text-zinc-100 px-4 py-2.5 text-xs font-medium inline-flex items-center gap-1.5 active:bg-white/10 transition-colors whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5 text-[#00F0FF]" strokeWidth={1.9} />
              <span>Capabilities</span>
            </Link>
          </div>
        </section>

        {/* Chapter 2 — Piercing the Subtropical Jungle */}
        <section
          ref={(el) => {
            sectionRefs.current[1] = el;
          }}
          className="min-h-[86svh] px-5 pt-20 flex flex-col items-center text-center justify-start"
        >
          <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-white">
            Piercing the
          </h2>
          <p className="text-[27px] font-light italic tracking-tight leading-tight text-zinc-200 mt-0.5">
            Subtropical Jungle
          </p>

          <p className="text-[12.5px] text-zinc-300/90 max-w-[320px] mt-2.5 leading-relaxed font-light">
            Optical cameras stop at wet foliage and monsoon clouds. NISAR&apos;s 24.0 cm L-band microwaves slice straight through Meghalaya canopy to bedrock.
          </p>

          <div
            role="tablist"
            aria-label="3D Earth spectrum mode"
            className="mt-4 inline-flex items-center rounded-full border border-white/15 bg-zinc-950/75 backdrop-blur-xl p-1 text-[11px] font-mono"
          >
            <button
              type="button"
              role="tab"
              aria-selected={canopyMode === "optical"}
              onClick={() => setCanopyMode("optical")}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                canopyMode === "optical"
                  ? "bg-white/[0.14] text-white"
                  : "text-zinc-400"
              }`}
            >
              Visible Optical
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={canopyMode === "radar"}
              onClick={() => setCanopyMode("radar")}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                canopyMode === "radar"
                  ? "bg-[#00F0FF] text-zinc-950 font-semibold"
                  : "text-[#00F0FF]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  canopyMode === "radar" ? "bg-zinc-950" : "bg-[#00F0FF]"
                }`}
              />
              NISAR L-Band
            </button>
          </div>
        </section>

        {/* Chapter 3 — Millimeter Fault Deformation Tracking */}
        <section
          ref={(el) => {
            sectionRefs.current[2] = el;
          }}
          className="min-h-[90svh] px-5 pt-14 flex flex-col justify-start"
        >
          <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-white">
            Millimeter Fault
          </h2>
          <p className="text-[26px] font-light italic tracking-tight leading-tight text-zinc-200 mt-0.5">
            Deformation Tracking
          </p>

          <p className="text-[12.5px] text-zinc-300/90 mt-2.5 max-w-[330px] leading-relaxed font-light">
            Comparing repeat passes turns fractions of a radar wavelength into continuous strain gradients across the Kopili Fault Zone.
          </p>

          <div
            role="tablist"
            aria-label="InSAR comparison stage"
            className="mt-4 inline-flex self-start items-center rounded-full border border-white/15 bg-zinc-950/80 backdrop-blur-xl p-1 text-[10px] font-mono gap-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={insarStage === "pass1"}
              onClick={() => setInsarStage("pass1")}
              className={`px-2.5 py-1.5 rounded-full transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                insarStage === "pass1"
                  ? "bg-white/[0.14] text-white"
                  : "text-zinc-400"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  insarStage === "pass1" ? "bg-[#00F0FF]" : "bg-zinc-600"
                }`}
              />
              1. Day 0
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={insarStage === "pass2"}
              onClick={() => setInsarStage("pass2")}
              className={`px-2.5 py-1.5 rounded-full transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                insarStage === "pass2"
                  ? "bg-white/[0.14] text-white"
                  : "text-zinc-400"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  insarStage === "pass2" ? "bg-[#F59E0B]" : "bg-zinc-600"
                }`}
              />
              2. Day 12
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={insarStage === "interferogram"}
              onClick={() => setInsarStage("interferogram")}
              className={`px-2.5 py-1.5 rounded-full transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                insarStage === "interferogram"
                  ? "bg-[#FF2A36]/20 border border-[#FF2A36]/45 text-white"
                  : "text-zinc-400 border border-transparent"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  insarStage === "interferogram" ? "bg-[#FF2A36]" : "bg-zinc-600"
                }`}
              />
              3. Comparison
            </button>
          </div>

          <p className="text-[11.5px] text-zinc-200 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] mt-2.5 max-w-[320px] leading-snug font-light">
            <span className={`font-medium ${activeCaption.leadColor}`}>
              {activeCaption.lead}
            </span>{" "}
            {activeCaption.text}
          </p>
        </section>

        {/* Chapter 4 — Dual AI & GNSS Pre-Seismic Intelligence */}
        <section
          ref={(el) => {
            sectionRefs.current[3] = el;
          }}
          className="min-h-[84svh] px-5 pt-20 flex flex-col items-center text-center justify-start"
        >
          <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-white">
            Dual AI &amp; GNSS
          </h2>
          <p className="text-[26px] font-light italic tracking-tight leading-tight text-zinc-200 mt-0.5">
            Pre-Seismic Intelligence
          </p>

          <p className="text-[12.5px] text-zinc-300/90 max-w-[320px] mt-3 leading-relaxed font-light">
            TECTRA V6, Sentinel-1C/D V4, Continuous-Time BiGRU v4, and Meta-Learner v2 fuse 16 GNSS stations with live NCS-India · EMSC · USGS micro-seismicity.
          </p>

          <Link
            href="/workbench"
            className="mt-5 rounded-full bg-white text-zinc-950 px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 active:bg-zinc-200 transition-colors"
          >
            <span>Explore Interactive Workbench</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.2} />
          </Link>
        </section>
      </div>

      {/* Chapter 5 — Engineered for Deep Crustal Vision */}
      <section
        ref={(el) => {
          sectionRefs.current[4] = el;
        }}
        className="relative z-10 px-4 pt-14 pb-36 space-y-4 border-t border-white/[0.06]"
      >
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-zinc-950/80 text-[10.5px] font-mono text-zinc-400">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#00F0FF]" />
            <span>Core Technological Pillars</span>
          </div>
          <h2 className="text-[24px] font-semibold text-white text-center leading-tight tracking-tight">
            Engineered for
            <br />
            Deep Crustal Vision
          </h2>
          <p className="text-xs text-zinc-400 font-light leading-relaxed max-w-[320px] mx-auto">
            Combining orbital L-band microwave physics, interferometric strain analysis, and deep-learning dislocation models.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-md p-4 space-y-3"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full"
                  style={{
                    background: `radial-gradient(circle, ${pillar.tint} 0%, transparent 72%)`,
                  }}
                />

                <div className="relative flex items-start gap-3">
                  <div
                    className="w-9 h-9 rounded-xl border border-white/10 bg-black/50 flex items-center justify-center shrink-0"
                    style={{ color: pillar.accent }}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div
                      className="text-[9.5px] font-mono uppercase tracking-wider"
                      style={{ color: pillar.accent }}
                    >
                      {pillar.eyebrow.includes("λ") ? (
                        <>
                          MICROWAVE WAVELENGTH{" "}
                          <span className="normal-case">λ</span> = 24 CM
                        </>
                      ) : (
                        pillar.eyebrow
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-white leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="text-xs text-zinc-400 font-light leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>
                </div>

                <div className="relative border-t border-white/[0.07] pt-2.5 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-zinc-500">{pillar.metricLabel}</span>
                  <span className={`font-semibold ${pillar.metricColor}`}>
                    {pillar.metricValue}
                  </span>
                </div>
              </article>
            );
          })}
        </div>

        <div className="pt-3 flex justify-center">
          <Link
            href="/capabilities"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-white/15 bg-zinc-950/80 text-xs font-mono text-white active:bg-white/10 transition-colors"
          >
            <span>Explore Full Technical Capabilities</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#00F0FF]" />
          </Link>
        </div>
      </section>
    </div>
  );
}
