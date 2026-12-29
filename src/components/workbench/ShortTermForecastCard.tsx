"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { OefForecast, OefVerificationStats } from "@/lib/telemetry-types";

interface ShortTermForecastCardProps {
  oefForecast: OefForecast | null;
  oefVerification?: OefVerificationStats | null;
  scenarioLabel?: string;
}

const CX = 70;
const CY = 66;
const R = 46;
const START_DEG = 150;
const SWEEP_DEG = 240;
const ARC_LEN = (2 * Math.PI * R * SWEEP_DEG) / 360;
const BASELINE_M5_30D = 0.14; // 0.0046/d * 30 from ETAS-i v1.2

function polar(deg: number, radius: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(rad),
    y: CY + radius * Math.sin(rad),
  };
}

const START_PT = polar(START_DEG, R);
const END_PT = polar(START_DEG + SWEEP_DEG, R);
const ARC_PATH = `M ${START_PT.x.toFixed(2)} ${START_PT.y.toFixed(2)} A ${R} ${R} 0 1 1 ${END_PT.x.toFixed(2)} ${END_PT.y.toFixed(2)}`;
const TICK_ANGLES = [START_DEG, START_DEG + SWEEP_DEG * 0.5, START_DEG + SWEEP_DEG];

function getTierLabel(pct: number): string {
  if (pct >= 85) return "Very Likely";
  if (pct >= 60) return "Likely";
  if (pct >= 25) return "Moderate";
  return "Low";
}

function getProbabilityColor(pct: number): string {
  if (pct >= 70) return "#FF2A36";
  if (pct >= 25) return "#F59E0B";
  return "#00F0FF";
}

function formatRatio(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio < 0) return "1.0× NORMAL";
  if (ratio >= 10) return `${Math.round(ratio)}× NORMAL`;
  return `${ratio.toFixed(1)}× NORMAL`;
}

function getRatioBadgeStyle(ratio: number): { color: string; borderColor: string; backgroundColor: string } {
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

interface ArcDialProps {
  horizonLabel: string;
  magPill: string;
  probPct: number;
  ratio: number;
  strokeColor: string;
  title: string;
  caption: string;
  expectedLabel: string;
}

function ArcDial({
  horizonLabel,
  magPill,
  probPct,
  ratio,
  strokeColor,
  title,
  caption,
  expectedLabel,
}: ArcDialProps) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(probPct) ? probPct : 0));
  const dashOffset = ARC_LEN * (1 - clamped / 100);
  const tier = getTierLabel(clamped);

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 flex flex-col items-center justify-between text-center h-full">
      <div className="flex flex-col items-center w-full">
        {/* Crisp Horizon + Bright Magnitude Pill Header */}
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <span className="text-[11px] font-mono text-zinc-400 tracking-wide whitespace-nowrap">
            {horizonLabel}
          </span>
          <span className="text-[11px] font-mono font-semibold text-zinc-100 bg-white/[0.06] border border-white/10 px-1.5 py-0.5 rounded whitespace-nowrap">
            {magPill}
          </span>
        </div>

        <div className="relative w-[128px] h-[106px] flex items-center justify-center">
          <svg viewBox="0 0 140 120" className="w-full h-full" aria-hidden="true">
            {TICK_ANGLES.map((deg) => {
              const inner = polar(deg, R + 6);
              const outer = polar(deg, R + 10);
              return (
                <line
                  key={deg}
                  x1={inner.x.toFixed(2)}
                  y1={inner.y.toFixed(2)}
                  x2={outer.x.toFixed(2)}
                  y2={outer.y.toFixed(2)}
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              );
            })}

            <path
              d={ARC_PATH}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="6"
              strokeLinecap="round"
            />

            <path
              d={ARC_PATH}
              fill="none"
              stroke={strokeColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={ARC_LEN.toFixed(2)}
              strokeDashoffset={dashOffset.toFixed(2)}
              style={{ transition: "stroke-dashoffset 600ms ease, stroke 400ms ease" }}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center pt-0.5 pb-2 px-4">
            <span className="text-xl font-mono font-semibold text-white tracking-tight leading-none">
              {clamped.toFixed(1)}%
            </span>
            <span
              className="text-[8.5px] font-mono uppercase tracking-wider leading-none mt-1 whitespace-nowrap"
              style={{ color: strokeColor }}
            >
              {tier}
            </span>
          </div>
        </div>

        <span
          className="px-2 py-0.5 rounded border font-mono text-[9.5px] font-semibold mb-2 whitespace-nowrap"
          style={getRatioBadgeStyle(ratio)}
        >
          {formatRatio(ratio)}
        </span>

        <h3 className="text-sm font-medium text-white tracking-tight leading-snug">
          {title}
        </h3>
        <p className="text-[11px] text-zinc-400 font-light leading-snug mt-1 max-w-[200px]">
          {caption}
        </p>
      </div>

      <div className="mt-3 px-2.5 py-1 rounded border border-white/[0.06] bg-black/40 text-[10px] font-mono text-zinc-300 whitespace-nowrap">
        {expectedLabel}
      </div>
    </div>
  );
}

export default function ShortTermForecastCard({
  oefForecast,
  oefVerification,
  scenarioLabel,
}: ShortTermForecastCardProps) {
  const badgeText = (() => {
    if (!oefVerification) return "ACCURACY CHECK · 0/3 WEEKS";
    if (oefVerification.bss24h !== null) {
      const sign = oefVerification.bss24h >= 0 ? "+" : "";
      return `VERIFIED ACCURACY · ${sign}${oefVerification.bss24h.toFixed(2)}`;
    }
    const weeks = oefVerification.scored7dCount ?? 0;
    return `ACCURACY CHECK · ${weeks}/3 WEEKS`;
  })();

  const badgeTitle =
    oefVerification && oefVerification.bss24h !== null
      ? `Brier Skill Score (24h): ${oefVerification.bss24h >= 0 ? "+" : ""}${oefVerification.bss24h.toFixed(3)} · Scored windows: ${oefVerification.scored24hCount} (24h) / ${oefVerification.scored7dCount} (7d)${
          oefVerification.bss7d !== null
            ? ` · 7d BSS: ${oefVerification.bss7d >= 0 ? "+" : ""}${oefVerification.bss7d.toFixed(3)}`
            : ""
        }`
      : "TECTRA automatically grades its own 7-day forecasts against real earthquakes (Brier Skill Score) once 3 weekly windows finish.";

  const m3_24 = oefForecast?.m3_24h ?? { probPct: 0, expectedCount: 0 };
  const m3_7 = oefForecast?.m3_7d ?? { probPct: 0, expectedCount: 0 };
  const m4_7 = oefForecast?.m4_7d ?? { probPct: 0, expectedCount: 0 };
  const m5_30 = oefForecast?.m5_30d ?? { probPct: 0, expectedCount: 0 };

  const baseM3Day = Math.max(oefForecast?.trailingM3PerDay || 0.71, 0.01);
  const baseM3Week = baseM3Day * 7;
  const baseM4Week = Math.max(oefForecast?.trailingM4PerWeek || 0.54, 0.01);
  const baseM5Month = BASELINE_M5_30D;

  const rM3_24 = m3_24.expectedCount / baseM3Day;
  const rM3_7 = m3_7.expectedCount / baseM3Week;
  const rM4_7 = m4_7.expectedCount / baseM4Week;
  const rM5_30 = m5_30.expectedCount / baseM5Month;

  const colorM3_24 = getProbabilityColor(m3_24.probPct);
  const colorM3_7 = getProbabilityColor(m3_7.probPct);
  const colorM4_7 = getProbabilityColor(m4_7.probPct);
  const colorM5_30 = getProbabilityColor(m5_30.probPct);

  return (
    <Card className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 backdrop-blur-md text-zinc-100">
      <CardContent className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div
            className="space-y-1"
            title="Temporal outlook: ETAS-i v1.2 · Spatial shaking grid: ETAS-i v1.4.1 with 135 active fault segments (S-IGPE +0.63)"
          >
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              <span>LIVE TREMOR OUTLOOK · UPDATED EVERY 15 MIN</span>
              {scenarioLabel && (
                <span className="px-1.5 py-0.2 rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B] text-[9px] font-semibold">
                  {scenarioLabel}
                </span>
              )}
            </div>
            <h2 className="text-lg font-medium text-white tracking-tight">
              Small, Moderate &amp; Strong Quake Outlook
            </h2>
            <p className="text-xs text-zinc-400 font-light">
              Live likelihood across all four horizons within 250 km of the Kopili Fault, compared directly to each horizon&apos;s normal background rate.
            </p>
          </div>

          <span
            title={badgeTitle}
            className="px-2.5 py-1 rounded border border-white/10 bg-black/40 text-[10px] font-mono text-zinc-300 whitespace-nowrap self-start shrink-0"
          >
            {badgeText}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          <ArcDial
            horizonLabel="NEXT 24H"
            magPill="M3.0+"
            probPct={m3_24.probPct}
            ratio={rM3_24}
            strokeColor={colorM3_24}
            title="Small Tremor (M3.0+)"
            caption="Light shaking, mostly noticed indoors"
            expectedLabel={`Expected: ~${m3_24.expectedCount.toFixed(1)} tremors · 24h`}
          />
          <ArcDial
            horizonLabel="NEXT 7D"
            magPill="M3.0+"
            probPct={m3_7.probPct}
            ratio={rM3_7}
            strokeColor={colorM3_7}
            title="Weekly Small Tremors (M3.0+)"
            caption="Routine weekly background tremors in Assam–Meghalaya"
            expectedLabel={`Expected: ~${m3_7.expectedCount.toFixed(1)} tremors · 7d`}
          />
          <ArcDial
            horizonLabel="NEXT 7D"
            magPill="M4.0+"
            probPct={m4_7.probPct}
            ratio={rM4_7}
            strokeColor={colorM4_7}
            title="Moderate Quake (M4.0+)"
            caption="Clearly felt across Guwahati, Shillong & Kopili"
            expectedLabel={`Expected: ~${m4_7.expectedCount.toFixed(1)} quakes · 7d`}
          />
          <ArcDial
            horizonLabel="NEXT 30D"
            magPill="M5.0+"
            probPct={m5_30.probPct}
            ratio={rM5_30}
            strokeColor={colorM5_30}
            title="Strong Quake (M5.0+)"
            caption="Strong regional shaking across Assam–Meghalaya"
            expectedLabel={`Expected: ~${m5_30.expectedCount.toFixed(2)} quakes · 30d`}
          />
        </div>
      </CardContent>
    </Card>
  );
}
