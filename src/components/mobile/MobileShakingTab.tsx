"use client";

import React, { useId, useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { OefCityShaking } from "@/lib/telemetry-types";

interface MobileShakingTabProps {
  cities?: OefCityShaking[];
  selectedCityId: string;
  onSelectCityId: (id: string) => void;
}

type IntensityMode = "light" | "strong";

function getShakingColor(prob: number): string {
  if (prob >= 60) return "#FF2A36";
  if (prob >= 25) return "#F59E0B";
  return "#00F0FF";
}

function getLevelPill(prob: number): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  if (prob >= 60) {
    return {
      label: "High",
      color: "#FF2A36",
      bg: "rgba(255,42,54,0.10)",
      border: "rgba(255,42,54,0.35)",
    };
  }
  if (prob >= 35) {
    return {
      label: "Elevated",
      color: "#F59E0B",
      bg: "rgba(245,158,11,0.10)",
      border: "rgba(245,158,11,0.35)",
    };
  }
  if (prob >= 15) {
    return {
      label: "Moderate",
      color: "#F59E0B",
      bg: "rgba(245,158,11,0.08)",
      border: "rgba(245,158,11,0.28)",
    };
  }
  return {
    label: "Quiet",
    color: "#00F0FF",
    bg: "rgba(0,240,255,0.08)",
    border: "rgba(0,240,255,0.26)",
  };
}

function getSoilShort(siteClass: string): string {
  switch (siteClass) {
    case "B":
      return "Plateau Rock";
    case "C":
      return "Basin Soil";
    case "C/D":
      return "Valley Soil";
    case "D":
      return "Alluvium";
    default:
      return "Regional Soil";
  }
}

function getGroundExplanation(siteClass: string): string {
  switch (siteClass) {
    case "B":
      return "Hard granite bedrock dampens seismic waves — shaking feels noticeably gentler here than in the valley.";
    case "C":
      return "Sedimentary basin soil slightly amplifies nearby tremors along the Kopili corridor.";
    case "C/D":
      return "Soft Brahmaputra valley sediments gently amplify shaking compared to nearby hill rock.";
    case "D":
      return "Deep floodplain alluvium amplifies ground waves more strongly than bedrock during nearby shocks.";
    default:
      return "Local subsurface layers adjust incoming ground waves based on soil stiffness.";
  }
}

function getSensoryDescription(prob: number, mode: IntensityMode): string {
  if (mode === "strong") {
    if (prob >= 60) {
      return "Strong chance of noticeable rattle in windows, dishes, and upper floors during nearby shocks.";
    }
    if (prob >= 25) {
      return "Moderate chance of felt indoor rattling — loose glassware and hanging objects may vibrate briefly.";
    }
    return "Low chance of window or dish rattling this week; most days should feel still indoors.";
  }
  if (prob >= 60) {
    return "High chance of gentle-to-noticeable indoor swaying felt by resting residents, especially upstairs.";
  }
  if (prob >= 25) {
    return "Hanging lights may sway slightly during nearby tremors; felt mainly indoors while resting.";
  }
  return "Most people won't notice anything; at most a faint indoor sway on upper floors.";
}

function buildPeriodicWavePath(amplitude: number): string {
  const midY = 26;
  const period = 48;
  const totalWidth = 192; // 4 seamless periods for -48px loop
  const pts: string[] = [];
  for (let x = 0; x <= totalWidth; x += 2) {
    const phase = (x / period) * Math.PI * 2;
    const envelope = 0.82 + 0.18 * Math.cos(phase);
    const y = midY - Math.sin(phase) * amplitude * envelope;
    pts.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(2)}`);
  }
  return pts.join(" ");
}

export default function MobileShakingTab({
  cities,
  selectedCityId,
  onSelectCityId,
}: MobileShakingTabProps) {
  const [intensityMode, setIntensityMode] = useState<IntensityMode>("light");
  const [showMethod, setShowMethod] = useState(false);
  const rawId = useId();
  const clipId = `mob-shake-clip-${rawId.replace(/:/g, "")}`;

  const resolvedCity = useMemo(() => {
    if (!cities || cities.length === 0) return null;
    return cities.find((c) => c.id === selectedCityId) ?? cities[0];
  }, [cities, selectedCityId]);

  if (!cities || cities.length === 0 || !resolvedCity) {
    return (
      <section className="rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-md p-5 text-center space-y-1.5">
        <div className="text-sm font-medium text-white">Local Shaking Data Pending</div>
        <p className="text-xs text-zinc-400 font-light">
          Live city shaking probabilities appear as soon as the 15-minute seismic pulse syncs.
        </p>
      </section>
    );
  }

  const getProb = (city: OefCityShaking): number => {
    const raw = intensityMode === "light" ? city.probMmi3_7d : city.probMmi4_7d;
    return Math.min(99.9, Math.max(0, Number.isFinite(raw) ? raw : 0));
  };

  const activeProb = getProb(resolvedCity);
  const activeColor = getShakingColor(activeProb);
  const waveAmp = Math.max(2.8, Math.min(18.5, 2.8 + (activeProb / 100) * 15.7));
  const wavePath = buildPeriodicWavePath(waveAmp);

  const takeaway =
    resolvedCity.rateRatio >= 1.5
      ? `Elevated clustering near ${resolvedCity.name} — above-average chance of feeling a tremor this week (${resolvedCity.rateRatio.toFixed(1)}× normal).`
      : resolvedCity.rateRatio >= 0.95
      ? `Activity near ${resolvedCity.name} is tracking close to its typical weekly average (${resolvedCity.rateRatio.toFixed(1)}×).`
      : `Activity near ${resolvedCity.name} is currently below its normal weekly average (${resolvedCity.rateRatio.toFixed(1)}×).`;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-md p-4 space-y-3.5">
        <h2 className="text-base font-medium text-white tracking-tight">
          Will You Feel Shaking?
        </h2>

        {/* Full-Width 2-Pill Toggle */}
        <div
          role="tablist"
          aria-label="Shaking intensity level"
          className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-black/50 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={intensityMode === "light"}
            onClick={() => setIntensityMode("light")}
            className={`py-2 px-2 rounded-lg text-[11.5px] font-medium transition-colors whitespace-nowrap ${
              intensityMode === "light"
                ? "bg-white/[0.11] text-white border border-white/15"
                : "text-zinc-400 border border-transparent"
            }`}
          >
            Light Indoor Sway
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={intensityMode === "strong"}
            onClick={() => setIntensityMode("strong")}
            className={`py-2 px-2 rounded-lg text-[11.5px] font-medium transition-colors whitespace-nowrap ${
              intensityMode === "strong"
                ? "bg-white/[0.11] text-white border border-white/15"
                : "text-zinc-400 border border-transparent"
            }`}
          >
            Rattling Windows
          </button>
        </div>

        {/* 2x2 Selectable City Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {cities.map((city) => {
            const prob = getProb(city);
            const color = getShakingColor(prob);
            const level = getLevelPill(prob);
            const isSelected = city.id === resolvedCity.id;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => onSelectCityId(city.id)}
                style={
                  isSelected
                    ? {
                        borderColor: `${color}80`,
                        backgroundColor: "rgba(255,255,255,0.055)",
                      }
                    : undefined
                }
                className={`rounded-xl border p-3 text-left transition-colors min-w-0 ${
                  isSelected
                    ? ""
                    : "border-white/[0.08] bg-white/[0.02] active:bg-white/[0.05]"
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full shrink-0 animate-pulse"
                      style={{ backgroundColor: color }}
                    />
                  )}
                  <span className="text-xs font-semibold text-white truncate">
                    {city.name}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-zinc-500 mt-0.5 truncate">
                  {getSoilShort(city.siteClass)}
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-1.5">
                  <span
                    className="text-xl font-mono font-semibold leading-none tabular-nums"
                    style={{ color }}
                  >
                    {prob.toFixed(1)}%
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded border text-[9.5px] font-mono font-semibold whitespace-nowrap leading-none"
                    style={{
                      color: level.color,
                      backgroundColor: level.bg,
                      borderColor: level.border,
                    }}
                  >
                    {level.label}
                  </span>
                </div>

                {/* 5-Segment Meter */}
                <div className="mt-2.5 flex items-center gap-1" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((seg) => {
                    const fillPct = Math.min(100, Math.max(0, ((prob - seg * 20) / 20) * 100));
                    return (
                      <div
                        key={seg}
                        className="h-1 flex-1 rounded-full bg-white/[0.07] overflow-hidden"
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${fillPct.toFixed(1)}%`, backgroundColor: color }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div
                  className={`mt-2 text-[10px] font-mono ${
                    city.rateRatio >= 3.0
                      ? "text-[#FF2A36]"
                      : city.rateRatio >= 1.5
                      ? "text-[#F59E0B]"
                      : "text-zinc-400"
                  }`}
                >
                  {city.rateRatio.toFixed(1)}× normal
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Stacked Selected-City Briefing Card */}
      <section className="rounded-2xl border border-white/10 bg-[#06090f]/90 backdrop-blur-md p-4 space-y-4">
        {/* Top Row: Clipped 96x52 Wave + City Sensory Impact */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative w-[96px] h-[52px] shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-black/50">
            <svg
              width="96"
              height="52"
              viewBox="0 0 96 52"
              className="block w-[96px] h-[52px] overflow-hidden"
              aria-hidden="true"
            >
              <defs>
                <clipPath id={clipId}>
                  <rect x="0" y="0" width="96" height="52" />
                </clipPath>
              </defs>
              <line
                x1="0"
                y1="26"
                x2="96"
                y2="26"
                stroke="rgba(255,255,255,0.10)"
                strokeWidth="1"
              />
              <g clipPath={`url(#${clipId})`}>
                <g>
                  <path
                    d={wavePath}
                    fill="none"
                    stroke={activeColor}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    from="0 0"
                    to="-48 0"
                    dur="2.8s"
                    repeatCount="indefinite"
                  />
                </g>
              </g>
            </svg>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
              {resolvedCity.name.toUpperCase()} ·{" "}
              {intensityMode === "light" ? "LIGHT INDOOR SWAY" : "RATTLING WINDOWS"}
            </div>
            <p className="text-xs text-zinc-300 font-light leading-snug">
              {getSensoryDescription(activeProb, intensityMode)}
            </p>
          </div>
        </div>

        {/* Middle: Local Ground Amplification */}
        <div className="border-y border-white/[0.08] py-3 space-y-1">
          <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
            LOCAL GROUND AMPLIFICATION
          </div>
          <div className="text-sm font-medium text-white leading-snug">
            {resolvedCity.siteLabel}{" "}
            <span className="text-[10px] font-mono text-zinc-500 font-normal whitespace-nowrap">
              · Class {resolvedCity.siteClass}
            </span>
          </div>
          <p className="text-xs text-zinc-400 font-light leading-snug">
            {getGroundExplanation(resolvedCity.siteClass)}
          </p>
        </div>

        {/* Bottom: Side-by-Side Odds + Takeaway + Physics Drawer */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3 text-xs font-mono">
            <span className="text-zinc-400">Light indoor sway (7d)</span>
            <span
              className="font-semibold whitespace-nowrap tabular-nums"
              style={{ color: getShakingColor(resolvedCity.probMmi3_7d) }}
            >
              {resolvedCity.probMmi3_7d.toFixed(1)}%
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs font-mono">
            <span className="text-zinc-400">Rattling windows (7d)</span>
            <span
              className="font-semibold whitespace-nowrap tabular-nums"
              style={{ color: getShakingColor(resolvedCity.probMmi4_7d) }}
            >
              {resolvedCity.probMmi4_7d.toFixed(1)}%
            </span>
          </div>

          <p className="text-xs text-zinc-300 font-light leading-snug pt-2 border-t border-white/[0.06]">
            {takeaway}
          </p>

          <button
            type="button"
            onClick={() => setShowMethod((v) => !v)}
            className="w-full flex items-center justify-between pt-2 border-t border-white/[0.06] text-[11px] font-mono text-zinc-400 active:text-white"
          >
            <span>Physics Method</span>
            {showMethod ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showMethod && (
            <div className="rounded-xl border border-white/[0.07] bg-black/40 p-3 text-[11px] font-mono text-zinc-400 leading-relaxed">
              MMI III+ (Light Indoor Sway) · MMI IV+ (Rattling Windows) · Allen 2012 · Worden 2012 · ETAS-i v1.4.1 S-IGPE +0.63 · NEHRP site classes (B / C / C-D / D)
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
