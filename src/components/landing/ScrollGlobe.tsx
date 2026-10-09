"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Globe from "@/components/ui/globe";
import FlightButton from "@/components/ui/FlightButton";
import { cn } from "@/lib/utils";
import DualPassControl, { InSARStage } from "@/components/landing/DualPassControl";

interface ScrollGlobeProps {
  sections: {
    id: string;
    badge?: string;
    title: string;
    subtitle?: string;
    description: string;
    align?: "left" | "center" | "right";
    features?: { title: string; description: string }[];
    actions?: { label: string; variant: "primary" | "secondary"; href?: string; onClick?: () => void }[];
  }[];
  globeConfig?: {
    positions: {
      top: string;
      left: string;
      scale: number;
    }[];
  };
  className?: string;
}

// 1. Differentiated Coordinates:
// • Hero: Framed on right
// • Canopy: Giant up-close Earth horizon rising from the bottom
// • InSAR: Right side
// • AI: Large sweeping Earth in bottom-right corner
const defaultGlobeConfig = {
  positions: [
    { top: "50%", left: "71%", scale: 1.15 }, // 01 Hero: Right side
    { top: "116%", left: "50%", scale: 2.35 }, // 02 Canopy: Up close, bottom horizon
    { top: "50%", left: "74%", scale: 1.85 }, // 03 InSAR: Right side
    { top: "92%", left: "84%", scale: 2.0 },  // 04 AI: Bottom-right sweeping arc
  ],
};

const parsePercent = (str: string): number => parseFloat(str.replace("%", ""));

export default function ScrollGlobe({
  sections,
  globeConfig = defaultGlobeConfig,
  className,
}: ScrollGlobeProps) {
  const [activeSection, setActiveSection] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [globeTransform, setGlobeTransform] = useState("");
  const [globeOpacity, setGlobeOpacity] = useState(1);
  const [isPastContainer, setIsPastContainer] = useState(false);
  const [canopyMode, setCanopyMode] = useState<"optical" | "radar">("optical");
  const [insarStage, setInsarStage] = useState<InSARStage>("interferogram");

  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const animationFrameId = useRef<number | undefined>(undefined);

  const calculatedPositions = useMemo(() => {
    return globeConfig.positions.map((pos) => ({
      top: parsePercent(pos.top),
      left: parsePercent(pos.left),
      scale: pos.scale,
    }));
  }, [globeConfig.positions]);

  const updateScrollPosition = useCallback(() => {
    const scrollTop = window.pageYOffset;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = Math.min(Math.max(scrollTop / (docHeight || 1), 0), 1);
    setScrollProgress(progress);

    // Smooth exit fade when scrolling past ScrollGlobe into Capabilities
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const fadeThreshold = window.innerHeight * 0.7;
      const exitOpacity = Math.max(0, Math.min(1, rect.bottom / fadeThreshold));
      setGlobeOpacity(exitOpacity);
      setIsPastContainer(rect.bottom <= 80 || exitOpacity <= 0.05);
    }

    // Identify active section based on viewport center
    const viewportCenter = window.innerHeight / 2;
    let newActiveSection = 0;
    let minDistance = Infinity;

    sectionRefs.current.forEach((ref, index) => {
      if (ref) {
        const rect = ref.getBoundingClientRect();
        const sectionCenter = rect.top + rect.height / 2;
        const distance = Math.abs(sectionCenter - viewportCenter);

        if (distance < minDistance) {
          minDistance = distance;
          newActiveSection = index;
        }
      }
    });

    const currentPos = calculatedPositions[newActiveSection] || calculatedPositions[0];
    const transform = `translate3d(${currentPos.left}vw, ${currentPos.top}vh, 0) translate3d(-50%, -50%, 0) scale3d(${currentPos.scale}, ${currentPos.scale}, 1)`;

    setGlobeTransform(transform);
    setActiveSection(newActiveSection);
  }, [calculatedPositions]);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        animationFrameId.current = requestAnimationFrame(() => {
          updateScrollPosition();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    updateScrollPosition();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [updateScrollPosition]);

  useEffect(() => {
    const initialPos = calculatedPositions[0];
    const initialTransform = `translate3d(${initialPos.left}vw, ${initialPos.top}vh, 0) translate3d(-50%, -50%, 0) scale3d(${initialPos.scale}, ${initialPos.scale}, 1)`;
    setGlobeTransform(initialTransform);
  }, [calculatedPositions]);

  const isRadarActive = activeSection === 1 && canopyMode === "radar";

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full max-w-screen overflow-x-hidden min-h-screen bg-transparent text-white",
        className
      )}
    >
      {/* Top Precision Scroll Progress Bar */}
      <div className="fixed top-0 left-0 w-full h-[2px] bg-[#192233]/40 z-50">
        <div
          className="h-full bg-gradient-to-r from-[#00F0FF] via-[#2A68FF] to-[#FF2A36] will-change-transform shadow-[0_0_8px_rgba(0,240,255,0.6)]"
          style={{
            transform: `scaleX(${scrollProgress})`,
            transformOrigin: "left center",
            transition: "transform 0.1s ease-out",
          }}
        />
      </div>

      {/* Floating Side Navigation Dots */}
      <div
        className={cn(
          "hidden sm:flex fixed right-4 lg:right-8 top-1/2 -translate-y-1/2 z-40 transition-opacity duration-300",
          isPastContainer ? "opacity-0 pointer-events-none" : "opacity-100"
        )}
      >
        <div className="space-y-4">
          {sections.map((section, index) => (
            <div key={index} className="relative group flex items-center justify-end">
              <span className="mr-3 px-2 py-0.5 rounded text-[10px] font-mono whitespace-nowrap bg-[#060A10]/80 border border-white/10 text-[#8A99AD] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {section.badge?.split("//")[1]?.trim() || `0${index + 1}`}
              </span>

              <button
                onClick={() => {
                  sectionRefs.current[index]?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  });
                }}
                className={cn(
                  "w-2 h-2 rounded-full border transition-all duration-300 cursor-pointer",
                  activeSection === index
                    ? "bg-[#00F0FF] border-[#00F0FF] scale-125 shadow-[0_0_8px_#00F0FF]"
                    : "bg-transparent border-white/20 hover:border-white/60"
                )}
                aria-label={`Jump to section ${index + 1}`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Smooth 3D WebGL Globe with Dynamic Exit-Fade */}
      <div
        className="fixed z-10 pointer-events-none will-change-transform transition-all duration-[1200ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
        style={{
          transform: globeTransform,
          opacity: globeOpacity,
          visibility: isPastContainer ? "hidden" : "visible",
        }}
      >
        <Globe
          mode={isRadarActive ? "radar" : "optical"}
          isLocked={isRadarActive || activeSection === 2}
          isCanopySection={activeSection === 1}
          insarStage={activeSection === 2 ? insarStage : undefined}
        />
      </div>

      {/* Narrative Scroll Sections */}
      {sections.map((section, index) => (
        <section
          key={section.id}
          ref={(el) => {
            sectionRefs.current[index] = el;
          }}
          className={cn(
            "relative min-h-screen flex flex-col px-6 sm:px-12 lg:px-20 z-20 max-w-7xl mx-auto w-full",
            // Tailored vertical spacing for each view
            section.id === "canopy"
              ? "items-center text-center justify-start pt-28 sm:pt-32 pb-48"
              : section.id === "ai-geodesy"
              ? "items-center text-center justify-start pt-32 sm:pt-36 pb-36"
              : "items-start text-left justify-center py-20"
          )}
        >
          <div className="w-full max-w-2xl lg:max-w-3xl">
            {/* Headline with restored italic subtitle */}
            <h2 className="text-4xl sm:text-6xl font-bold font-display tracking-tight mb-6 leading-[1.08] text-balance">
              <span className="block text-white font-extrabold">
                {section.id === "hero" ? (
                  <>
                    Seeing through the{" "}
                    <span className="text-[#FF2A36] drop-shadow-[0_0_20px_rgba(255,42,54,0.35)]">
                      crust.
                    </span>
                  </>
                ) : (
                  section.title
                )}
              </span>
              {section.subtitle && (
                <span className="block mt-2 font-light italic text-[#E2E8F0] tracking-normal">
                  {section.subtitle}
                </span>
              )}
            </h2>

            {/* Clean description paragraph */}
            <p
              className={cn(
                "text-base sm:text-lg text-[#8A99AD] font-sans leading-relaxed mb-8 font-light max-w-xl text-pretty",
                section.align === "center" && "mx-auto"
              )}
            >
              {section.description}
            </p>

            {/* Interactive Canopy vs Bedrock Radar Controls (Section 2) */}
            {section.id === "canopy" && (
              <div className="flex flex-col items-center gap-3 mb-8">
                <div className="inline-flex p-1 rounded-xl bg-[#060A10]/90 border border-[#192233] backdrop-blur-md shadow-lg">
                  <button
                    type="button"
                    onClick={() => setCanopyMode("optical")}
                    className={cn(
                      "px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer",
                      canopyMode === "optical"
                        ? "bg-[#192233] text-white shadow-sm"
                        : "text-[#8A99AD] hover:text-white"
                    )}
                  >
                    Visible Optical (Canopy)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanopyMode("radar")}
                    className={cn(
                      "px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer flex items-center gap-2",
                      canopyMode === "radar"
                        ? "bg-[#00F0FF] text-[#030508] shadow-[0_0_15px_rgba(0,240,255,0.4)]"
                        : "text-[#00F0FF] hover:text-white"
                    )}
                  >
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        canopyMode === "radar" ? "bg-[#030508]" : "bg-[#00F0FF]"
                      )}
                    />
                    NISAR L-Band (Bedrock Radar)
                  </button>
                </div>

                <span className="font-mono text-[11px] text-[#8A99AD]/80">
                  {canopyMode === "radar"
                    ? "Earth locked: Bedrock InSAR phase fringes active across Shillong-Kopili fault"
                    : "Planetary rotation active: Standard optical canopy reflection"}
                </span>
              </div>
            )}

            {/* Dual-Pass Interferogram Controls for Slide 3 */}
            {(section.id === "insar" || index === 2) && (
              <DualPassControl
                stage={insarStage}
                onStageChange={setInsarStage}
              />
            )}

            {/* Refined Research-Grade Geodetic Specs (No generic card boxes) */}
            {section.features && section.id !== "canopy" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 mt-2 mb-8 w-full border-t border-white/10 text-left">
                {section.features.map((feat, fIdx) => (
                  <div key={fIdx} className="space-y-1.5 border-l border-white/15 pl-4">
                    <div className="text-[11px] font-mono tracking-wider uppercase text-white font-semibold flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-[#00F0FF]/70" />
                      {feat.title}
                    </div>
                    <p className="text-xs text-[#8A99AD] font-sans leading-relaxed font-light">
                      {feat.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Action Buttons: Updated with Custom FlightButton */}
            {section.actions && (
              <div
                className={cn(
                  "flex flex-wrap items-center gap-4",
                  section.align === "center" && "justify-center"
                )}
              >
                {section.actions.map((act, aIdx) => (
                  <FlightButton
                    key={aIdx}
                    text={act.label}
                    sentText={act.variant === "primary" ? "Launching..." : "Navigating..."}
                    variant={act.variant}
                    href={act.href}
                    onClick={act.onClick}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}