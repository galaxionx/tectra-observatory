"use client";

import React, { useId, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { OefCityShaking } from "@/lib/telemetry-types";

interface CityShakingCardProps {
  cities?: OefCityShaking[];
  preset?: "today" | "historical_2021" | "simulate";
}

type IntensityMode = "light" | "strong";

function getShakingColor(prob: number): string {
  if (prob >= 60) return "#FF2A36";
  if (prob >= 25) return "#F59E0B";
  return "#00F0FF";
}

function getSelectedBorderStyle(prob: number): {
  borderColor: string;
  backgroundColor: string;
} {
  if (prob >= 60) {
    return {
      borderColor: "rgba(255, 42, 54, 0.50)",
      backgroundColor: "rgba(255, 255, 255, 0.05)",
    };
  }
  if (prob >= 25) {
    return {
      borderColor: "rgba(245, 158, 11, 0.50)",
      backgroundColor: "rgba(255, 255, 255, 0.05)",
    };
  }
  return {
    borderColor: "rgba(0, 240, 255, 0.50)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  };
}

function getLevelPill(prob: number): { label: string; color: string; bg: string; border: string } {
  if (prob >= 60) {
    return {
      label: "High",
      color: "#FF2A36",
      bg: "rgba(255, 42, 54, 0.10)",
      border: "rgba(255, 42, 54, 0.35)",
    };
  }
  if (prob >= 35) {
    return {
      label: "Elevated",
      color: "#F59E0B",
      bg: "rgba(245, 158, 11, 0.10)",
      border: "rgba(245, 158, 11, 0.35)",
    };
  }
  if (prob >= 15) {
    return {
      label: "Moderate",
      color: "#F59E0B",
      bg: "rgba(245, 158, 11, 0.08)",
      border: "rgba(245, 158, 11, 0.28)",
    };
  }
  return {
    label: "Quiet",
    color: "#00F0FF",
    bg: "rgba(0, 240, 255, 0.08)",
    border: "rgba(0, 240, 255, 0.26)",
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
      return "Moderate chance of felt indoor rattling — hanging objects and loose glassware may vibrate briefly.";
    }
    return "Low chance of window or dish rattling this week; most days should feel completely still indoors.";
  }
  if (prob >= 60) {
    return "High likelihood of gentle-to-noticeable indoor swaying felt by resting residents, especially upstairs.";
  }
  if (prob >= 25) {
    return "Hanging lights may sway slightly during nearby tremors; felt mainly indoors while sitting quietly.";
  }
  return "Most people won't notice anything; at most a faint indoor sway on upper floors.";
}

function buildPeriodicWavePath(amplitude: number): string {
  const midY = 28;
  const period = 52;
  const totalWidth = 208; // 4 seamless periods for -52px translation loop
  const pts: string[] = [];
  for (let x = 0; x <= totalWidth; x += 2) {
    const phase = (x / period) * Math.PI * 2;
    const envelope = 0.82 + 0.18 * Math.cos(phase);
    const y = midY - Math.sin(phase) * amplitude * envelope;
    pts.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(2)}`);
  }
  return pts.join(" ");
}

function getRatioColorClass(ratio: number): string {
  if (ratio >= 3.0) return "text-[#FF2A36]";
  if (ratio >= 1.5) return "text-[#F59E0B]";
  return "text-zinc-400";
}

export default function CityShakingCard({ cities, preset = "today" }: CityShakingCardProps) {
  const [intensityMode, setIntensityMode] = useState<IntensityMode>("light");
  const [selectedCityId, setSelectedCityId] = useState<string>("guwahati");
  const rawId = useId();
  const clipId = `shaking-wave-clip-${rawId.replace(/:/g, "")}`;

  const resolvedCity = useMemo(() => {
    if (!cities || cities.length === 0) return null;
    return cities.find((c) => c.id === selectedCityId) ?? cities[0];
  }, [cities, selectedCityId]);

  if (!cities || cities.length === 0 || !resolvedCity) {
    return null;
  }

  const getProb = (city: OefCityShaking): number => {
    const raw = intensityMode === "light" ? city.probMmi3_7d : city.probMmi4_7d;
    return Math.min(99.9, Math.max(0, Number.isFinite(raw) ? raw : 0));
  };

  const activeProb = getProb(resolvedCity);
  const activeColor = getShakingColor(activeProb);
  const waveAmp = Math.max(3.0, Math.min(20.0, 3.0 + (activeProb / 100) * 17.0));
  const wavePath = buildPeriodicWavePath(waveAmp);

  const scenarioTag =
    preset === "historical_2021"
      ? "2021 REPLAY"
      : preset === "simulate"
      ? "STRESS TEST"
      : null;

  const takeaway =
    resolvedCity.rateRatio >= 1.5
      ? `Elevated clustering near ${resolvedCity.name} — above-average chance of feeling a tremor this week (${resolvedCity.rateRatio.toFixed(1)}× normal).`
      : resolvedCity.rateRatio >= 0.95
      ? `Activity near ${resolvedCity.name} is tracking close to its typical weekly average (${resolvedCity.rateRatio.toFixed(1)}×).`
      : `Activity near ${resolvedCity.name} is currently below its normal weekly average (${resolvedCity.rateRatio.toFixed(1)}×).`;

  return (
    <Card className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 backdrop-blur-md text-zinc-100">
      <CardContent className="p-6 w-full">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 w-full pb-4 border-b border-white/[0.08]">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              <span>LOCAL GROUND IMPACT · NEXT 7 DAYS</span>
              <span
                title="Pure-physics Allen et al. (2012) + Worden et al. (2012) attenuation over blind-verified ETAS-i v1.4.1 0.1° clustering (S-IGPE +0.63) & local NEHRP soil classes"
                className="px-1.5 py-0.5 rounded border border-white/10 bg-white/[0.03] text-[9.5px] font-mono text-zinc-300 tracking-wide cursor-help"
              >
                PHYSICS MODEL
              </span>
              {scenarioTag && (
                <span className="px-1.5 py-0.5 rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B] text-[9.5px] font-semibold">
                  {scenarioTag}
                </span>
              )}
            </div>
            <h2 className="text-lg font-medium text-white tracking-tight">
              Will You Feel Shaking This Week?
            </h2>
            <p className="text-xs text-zinc-400 font-light">
              Pick a city below to see how nearby tremors and local ground type affect what people actually feel indoors.
            </p>
          </div>

          {/* 2-Mode Intensity Segmented Toggle */}
          <div
            role="tablist"
            aria-label="Shaking intensity level"
            className="inline-flex items-center rounded-lg border border-white/10 bg-black/50 p-1 self-start shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={intensityMode === "light"}
              onClick={() => setIntensityMode("light")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                intensityMode === "light"
                  ? "bg-white/[0.10] text-white border border-white/15"
                  : "text-zinc-400 hover:text-zinc-200 border border-transparent"
              }`}
            >
              Light Indoor Sway
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={intensityMode === "strong"}
              onClick={() => setIntensityMode("strong")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                intensityMode === "strong"
                  ? "bg-white/[0.10] text-white border border-white/15"
                  : "text-zinc-400 hover:text-zinc-200 border border-transparent"
              }`}
            >
              Rattling Windows
            </button>
          </div>
        </div>

        {/* 4 Prominent Selectable City Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5">
          {cities.map((city) => {
            const prob = getProb(city);
            const color = getShakingColor(prob);
            const level = getLevelPill(prob);
            const isSelected = city.id === resolvedCity.id;
            const selectedStyle = isSelected ? getSelectedBorderStyle(prob) : undefined;

            return (
              <button
                key={city.id}
                type="button"
                onClick={() => setSelectedCityId(city.id)}
                style={selectedStyle}
                className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  isSelected
                    ? ""
                    : "border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/15"
                }`}
              >
                {/* Top Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {isSelected && (
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                    )}
                    <span className="text-sm font-semibold text-white truncate">
                      {city.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400 whitespace-nowrap shrink-0">
                    {getSoilShort(city.siteClass)}
                  </span>
                </div>

                {/* Hero Stat Row */}
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span
                    className="text-2xl font-mono font-semibold tracking-tight leading-none"
                    style={{ color }}
                  >
                    {prob.toFixed(1)}%
                  </span>
                  <span
                    className="px-2 py-0.5 rounded border text-[10px] font-mono font-semibold whitespace-nowrap"
                    style={{
                      color: level.color,
                      backgroundColor: level.bg,
                      borderColor: level.border,
                    }}
                  >
                    {level.label}
                  </span>
                </div>

                {/* 5-Segment Horizontal Pill Meter */}
                <div className="mt-3 flex items-center gap-1" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((segIdx) => {
                    const fillPct = Math.min(
                      100,
                      Math.max(0, ((prob - segIdx * 20) / 20) * 100)
                    );
                    return (
                      <div
                        key={segIdx}
                        className="h-1.5 flex-1 rounded-full bg-white/[0.06] overflow-hidden"
                      >
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${fillPct.toFixed(1)}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Footer Row */}
                <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                  <span className={isSelected ? "text-zinc-200" : "text-zinc-500"}>
                    {isSelected ? "Inspecting" : "Click to inspect"}
                  </span>
                  <span className={getRatioColorClass(city.rateRatio)}>
                    {city.rateRatio.toFixed(1)}× normal
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Dynamic Selected-City Briefing Panel */}
        <div className="mt-4 w-full rounded-xl border border-white/[0.08] bg-[#06090f]/80 p-5 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          {/* Column 1: Clipped Animated Ground-Wave SVG + Sensory Description */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative w-[104px] h-[56px] shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-black/50">
              <svg
                width="104"
                height="56"
                viewBox="0 0 104 56"
                className="block w-[104px] h-[56px] overflow-hidden"
                aria-hidden="true"
              >
                <defs>
                  <clipPath id={clipId}>
                    <rect x="0" y="0" width="104" height="56" />
                  </clipPath>
                </defs>
                <line
                  x1="0"
                  y1="28"
                  x2="104"
                  y2="28"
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
                      to="-52 0"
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

          {/* Column 2: Local Ground Amplification */}
          <div className="min-w-0 border-y lg:border-y-0 lg:border-x border-white/[0.08] py-4 lg:py-0 lg:px-6">
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
              LOCAL GROUND AMPLIFICATION
            </div>
            <div className="text-sm font-medium text-white mt-0.5 leading-snug">
              {resolvedCity.siteLabel}{" "}
              <span className="text-[10px] font-mono text-zinc-500 font-normal whitespace-nowrap">
                · Class {resolvedCity.siteClass}
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-light leading-snug mt-1">
              {getGroundExplanation(resolvedCity.siteClass)}
            </p>
          </div>

          {/* Column 3: Side-by-Side Odds Comparison + Takeaway */}
          <div className="min-w-0 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-4 text-xs font-mono">
              <span className="text-zinc-400">Light indoor sway (7d)</span>
              <span
                className="font-semibold whitespace-nowrap shrink-0"
                style={{ color: getShakingColor(resolvedCity.probMmi3_7d) }}
              >
                {resolvedCity.probMmi3_7d.toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 text-xs font-mono">
              <span className="text-zinc-400">Rattling windows &amp; dishes (7d)</span>
              <span
                className="font-semibold whitespace-nowrap shrink-0"
                style={{ color: getShakingColor(resolvedCity.probMmi4_7d) }}
              >
                {resolvedCity.probMmi4_7d.toFixed(1)}%
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-light leading-snug pt-2 border-t border-white/[0.06]">
              {takeaway}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
