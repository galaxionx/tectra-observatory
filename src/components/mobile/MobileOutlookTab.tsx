"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, ShieldCheck } from "lucide-react";
import type {
  MultiEngineEntry,
  OefCityShaking,
  OefForecast,
  OefVerificationStats,
  SensorAttribution,
} from "@/lib/telemetry-types";

interface MobileOutlookTabProps {
  riskPct: number;
  statusText: string;
  statusColor: string;
  explanation: string;
  confidence: number;
  ttfDays: number;
  multiEngine: MultiEngineEntry[];
  sensorAttribution: SensorAttribution;
  oefForecast: OefForecast | null;
  oefVerification: OefVerificationStats | null;
  onSelectCity: (cityId: string) => void;
}

const CX = 57;
const CY = 52;
const R = 44;
const START_DEG = 148;
const SWEEP_DEG = 244;
const ARC_LEN = (2 * Math.PI * R * SWEEP_DEG) / 360;
const BASELINE_M5_30D = 0.14;

function polar(deg: number, radius: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + radius * Math.cos(rad), y: CY + radius * Math.sin(rad) };
}

const START_PT = polar(START_DEG, R);
const END_PT = polar(START_DEG + SWEEP_DEG, R);
const ARC_PATH = `M ${START_PT.x.toFixed(2)} ${START_PT.y.toFixed(2)} A ${R} ${R} 0 1 1 ${END_PT.x.toFixed(2)} ${END_PT.y.toFixed(2)}`;

function getProbabilityColor(pct: number): string {
  if (pct >= 70) return "#FF2A36";
  if (pct >= 25) return "#F59E0B";
  return "#00F0FF";
}

function getTierLabel(pct: number): string {
  if (pct >= 85) return "Very Likely";
  if (pct >= 60) return "Likely";
  if (pct >= 25) return "Moderate";
  return "Low";
}

function getRatioBadgeStyle(ratio: number): {
  color: string;
  borderColor: string;
  backgroundColor: string;
} {
  if (ratio > 3.0) {
    return {
      color: "#FF2A36",
      borderColor: "rgba(255,42,54,0.38)",
      backgroundColor: "rgba(255,42,54,0.10)",
    };
  }
  if (ratio > 1.5) {
    return {
      color: "#F59E0B",
      borderColor: "rgba(245,158,11,0.38)",
      backgroundColor: "rgba(245,158,11,0.10)",
    };
  }
  return {
    color: "#00F0FF",
    borderColor: "rgba(0,240,255,0.28)",
    backgroundColor: "rgba(0,240,255,0.08)",
  };
}

function formatRatio(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio < 0) return "1.0× NORMAL";
  if (ratio >= 10) return `${Math.round(ratio)}× NORMAL`;
  return `${ratio.toFixed(1)}× NORMAL`;
}

function findProb(entries: MultiEngineEntry[], key: string, fallback: number): number {
  const hit = entries.find((e) => e.engine.toLowerCase().includes(key));
  return hit && Number.isFinite(hit.probability) ? hit.probability : fallback;
}

interface MobileArcDialProps {
  horizonLabel: string;
  magPill: string;
  probPct: number;
  ratio: number;
  title: string;
}

function MobileArcDial({
  horizonLabel,
  magPill,
  probPct,
  ratio,
  title,
}: MobileArcDialProps) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(probPct) ? probPct : 0));
  const color = getProbabilityColor(clamped);
  const dashOffset = ARC_LEN * (1 - clamped / 100);
  const badgeStyle = getRatioBadgeStyle(ratio);

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] px-2.5 py-3 flex flex-col items-center text-center min-w-0">
      <div className="flex items-center justify-center gap-1.5 mb-1">
        <span className="text-[0.625rem] font-mono text-zinc-400 tracking-wide whitespace-nowrap">
          {horizonLabel}
        </span>
        <span className="text-[0.625rem] font-mono font-semibold text-zinc-100 bg-white/[0.07] border border-white/10 px-1.5 py-0.5 rounded whitespace-nowrap leading-none">
          {magPill}
        </span>
      </div>

      <div className="relative w-[6.75rem] h-[5.6rem] flex items-center justify-center">
        <svg
          viewBox="0 0 114 94"
          className="block w-full h-full"
          aria-hidden="true"
        >
          <path
            d={ARC_PATH}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d={ARC_PATH}
            fill="none"
            stroke={color}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={ARC_LEN}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-1.5">
          <span className="text-[1.125rem] font-mono font-semibold text-white leading-none tabular-nums">
            {clamped.toFixed(1)}%
          </span>
          <span
            className="text-[0.53125rem] font-mono uppercase tracking-[0.06em] mt-1.5 leading-none whitespace-nowrap"
            style={{ color }}
          >
            {getTierLabel(clamped)}
          </span>
        </div>
      </div>

      <span
        className="mt-0.5 px-1.5 py-0.5 rounded border text-[0.5625rem] font-mono font-semibold whitespace-nowrap leading-none"
        style={badgeStyle}
      >
        {formatRatio(ratio)}
      </span>

      <div className="mt-2 text-[0.71875rem] font-medium text-zinc-100 leading-tight truncate w-full">
        {title}
      </div>
    </div>
  );
}

function shortenStatusLabel(raw: string): string {
  const low = raw.toLowerCase();
  if (low.includes("critical")) return "Critical";
  if (low.includes("pre-rupture")) return "Pre-Rupture";
  if (low.includes("elevated") || low.includes("advisory")) return "Elevated";
  if (low.includes("nominal")) return "Nominal";
  return raw;
}

function getHeroOneLiner(riskPct: number): string {
  if (riskPct >= 80) return "Elevated ground stress detected along the fault.";
  if (riskPct >= 50) return "Slightly elevated movement is being tracked.";
  return "Fault is locked in its normal rest cycle.";
}

export default function MobileOutlookTab({
  riskPct,
  statusText,
  statusColor,
  explanation,
  confidence,
  ttfDays,
  multiEngine,
  sensorAttribution,
  oefForecast,
  oefVerification,
  onSelectCity,
}: MobileOutlookTabProps) {
  const [showMethod, setShowMethod] = useState(false);
  const [showAccuracy, setShowAccuracy] = useState(false);

  const nisarProb = findProb(multiEngine, "nisar", 2.45);
  const s1Prob = findProb(multiEngine, "sentinel", 1.25);
  const gruProb = findProb(multiEngine, "temporal", 2.1);

  const m3_24h = oefForecast?.m3_24h ?? { probPct: 0, expectedCount: 0 };
  const m3_7d = oefForecast?.m3_7d ?? { probPct: 0, expectedCount: 0 };
  const m4_7d = oefForecast?.m4_7d ?? { probPct: 0, expectedCount: 0 };
  const m5_30d = oefForecast?.m5_30d ?? { probPct: 0, expectedCount: 0 };

  const baseM3Day = Math.max(0.05, oefForecast?.trailingM3PerDay || 0.71);
  const baseM3Week = baseM3Day * 7;
  const baseM4Week = Math.max(0.05, oefForecast?.trailingM4PerWeek || 0.54);

  const scoredCount = oefVerification?.scored7dCount ?? 0;
  const bss7d = oefVerification?.bss7d ?? null;
  const cities: OefCityShaking[] = oefForecast?.cityShaking ?? [];
  const leadCity = cities.find((c) => c.id === "guwahati") ?? cities[0] ?? null;
  const shortStatus = shortenStatusLabel(statusText);
  const heroLine = getHeroOneLiner(riskPct);
  void explanation;

  return (
    <div className="space-y-4">
      {/* Streamlined Hero Risk Card */}
      <section className="rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-md p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-white tracking-tight">
            Kopili Fault Status
          </h2>
          <span
            className="px-2.5 py-1 rounded-full border text-[0.625rem] font-mono font-semibold whitespace-nowrap leading-none"
            style={{
              color: statusColor,
              borderColor: `${statusColor}55`,
              backgroundColor: `${statusColor}14`,
            }}
          >
            {shortStatus}
          </span>
        </div>

        <div className="flex items-center gap-3.5">
          <span
            className="text-[2.25rem] font-mono font-semibold tracking-tight leading-none tabular-nums shrink-0"
            style={{ color: statusColor }}
          >
            {riskPct.toFixed(1)}%
          </span>
          <p className="text-xs text-zinc-300 font-light leading-snug min-w-0">
            {heroLine}
          </p>
        </div>

        {/* Tap-to-Expand Details & Sensors Drawer */}
        <button
          type="button"
          onClick={() => setShowMethod((v) => !v)}
          className="w-full flex items-center justify-between pt-2.5 border-t border-white/[0.07] text-[0.6875rem] font-mono text-zinc-400 active:text-white transition-colors"
        >
          <span>Details &amp; sensors</span>
          {showMethod ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {showMethod && (
          <div className="rounded-xl border border-white/[0.07] bg-black/40 p-3 space-y-2.5 text-[0.6875rem]">
            <div className="grid grid-cols-3 gap-2 font-mono">
              <div>
                <div className="text-[0.59375rem] text-zinc-500">NISAR L-Band</div>
                <div className="text-white font-semibold mt-0.5 tabular-nums">
                  {nisarProb.toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-[0.59375rem] text-zinc-500">Sentinel-1</div>
                <div className="text-white font-semibold mt-0.5 tabular-nums">
                  {s1Prob.toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-[0.59375rem] text-zinc-500">Temporal GRU</div>
                <div className="text-white font-semibold mt-0.5 tabular-nums">
                  {gruProb.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] font-mono text-[0.65625rem] text-zinc-300">
              <span>Est. calm: ~{ttfDays.toFixed(1)}d</span>
              <span>Confidence: {confidence.toFixed(0)}%</span>
            </div>

            <div className="font-mono text-[0.625rem] text-zinc-400 leading-relaxed">
              Weights · NISAR {sensorAttribution.nisarLband.toFixed(1)}% · Sentinel {sensorAttribution.sentinelCband.toFixed(1)}% · GRU {sensorAttribution.temporalHead.toFixed(1)}%
            </div>
          </div>
        )}
      </section>

      {/* 2x2 Probability-Coded Radial Dial Grid */}
      <section className="rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-md p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[0.9375rem] sm:text-base font-medium text-white tracking-tight whitespace-nowrap">
            Regional Quake Odds
          </h2>

          <button
            type="button"
            onClick={() => setShowAccuracy((v) => !v)}
            className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-white/10 bg-white/[0.04] text-[0.625rem] font-mono text-zinc-300 active:bg-white/[0.08]"
          >
            <ShieldCheck className="w-3 h-3 text-[#00F0FF]" />
            <span>
              {scoredCount >= 3 && bss7d !== null
                ? `Skill ${bss7d >= 0 ? "+" : ""}${bss7d.toFixed(2)}`
                : `Accuracy · ${Math.min(scoredCount, 3)}/3 Wks`}
            </span>
          </button>
        </div>

        {showAccuracy && (
          <div className="rounded-xl border border-white/[0.08] bg-black/40 p-3 text-[0.6875rem] text-zinc-300 font-light leading-relaxed">
            Live ETAS-i v1.2 forecasts are logged automatically and scored against incoming NCS-India, EMSC, and USGS catalogs across rolling 24h and 7d windows. Blind 2024–2026 CSEP validation confirmed positive skill before launch.
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <MobileArcDial
            horizonLabel="24H"
            magPill="M3.0+"
            probPct={m3_24h.probPct}
            ratio={m3_24h.expectedCount / baseM3Day}
            title="Small Tremor"
          />
          <MobileArcDial
            horizonLabel="7D"
            magPill="M3.0+"
            probPct={m3_7d.probPct}
            ratio={m3_7d.expectedCount / baseM3Week}
            title="Weekly Small"
          />
          <MobileArcDial
            horizonLabel="7D"
            magPill="M4.0+"
            probPct={m4_7d.probPct}
            ratio={m4_7d.expectedCount / baseM4Week}
            title="Moderate Quake"
          />
          <MobileArcDial
            horizonLabel="30D"
            magPill="M5.0+"
            probPct={m5_30d.probPct}
            ratio={m5_30d.expectedCount / BASELINE_M5_30D}
            title="Strong Quake"
          />
        </div>
      </section>

      {/* Single Sleek 1-Line Shaking Tab Link Card */}
      {leadCity && (
        <button
          type="button"
          onClick={() => onSelectCity(leadCity.id)}
          className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-white/10 bg-zinc-950/70 active:bg-white/[0.05] transition-colors text-left"
        >
          <span className="text-sm text-white truncate">
            Will you feel shaking this week?
          </span>
          <span className="text-xs font-mono text-[#00F0FF] whitespace-nowrap shrink-0 tabular-nums">
            {leadCity.name.includes("Hojai") ? "Hojai" : leadCity.name}{" "}
            {leadCity.probMmi3_7d.toFixed(1)}% →
          </span>
        </button>
      )}
    </div>
  );
}
