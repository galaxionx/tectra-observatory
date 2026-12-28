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

function getDialColor(pct: number, isModerateQuake: boolean): string {
  if (isModerateQuake) {
    if (pct >= 65) return "#FF2A36";
    if (pct >= 35) return "#F59E0B";
    return "#00F0FF";
  }
  return pct >= 50 ? "#F59E0B" : "#00F0FF";
}

interface ArcDialProps {
  eyebrow: string;
  probPct: number;
  title: string;
  meaning: string;
  expectedLabel: string;
  isModerateQuake?: boolean;
}

function ArcDial({
  eyebrow,
  probPct,
  title,
  meaning,
  expectedLabel,
  isModerateQuake = false,
}: ArcDialProps) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(probPct) ? probPct : 0));
  const strokeColor = getDialColor(clamped, isModerateQuake);
  const dashOffset = ARC_LEN * (1 - clamped / 100);
  const tier = getTierLabel(clamped);

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5 flex flex-col items-center text-center">
      <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-1">
        {eyebrow}
      </div>

      <div className="relative w-[156px] h-[132px] flex items-center justify-center">
        <svg viewBox="0 0 140 120" className="w-full h-full" aria-hidden="true">
          {/* Hairline outer ticks at 0%, 50%, 100% */}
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

          {/* Track arc */}
          <path
            d={ARC_PATH}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Value arc */}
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

        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
          <span className="text-2xl font-mono font-semibold text-white tracking-tight">
            {clamped.toFixed(1)}%
          </span>
          <span
            className="text-[10px] font-mono uppercase tracking-wider mt-0.5"
            style={{ color: strokeColor }}
          >
            {tier}
          </span>
        </div>
      </div>

      <h3 className="text-sm font-medium text-white tracking-tight mt-1">
        {title}
      </h3>
      <p className="text-[11px] text-zinc-400 font-light leading-snug mt-1 max-w-[210px]">
        {meaning}
      </p>
      <div className="mt-2.5 px-2.5 py-1 rounded border border-white/[0.06] bg-black/40 text-[10px] font-mono text-zinc-300">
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
    if (!oefVerification) return "AUTO-SCORING LEDGER · 0/3 WINDOWS";
    if (oefVerification.bss24h !== null) {
      const sign = oefVerification.bss24h >= 0 ? "+" : "";
      return `VERIFIED BSS ${sign}${oefVerification.bss24h.toFixed(2)}`;
    }
    return `AUTO-SCORING LEDGER · ${oefVerification.scored24hCount}/3 WINDOWS`;
  })();

  const m3_24 = oefForecast?.m3_24h ?? { probPct: 0, expectedCount: 0 };
  const m3_7 = oefForecast?.m3_7d ?? { probPct: 0, expectedCount: 0 };
  const m4_7 = oefForecast?.m4_7d ?? { probPct: 0, expectedCount: 0 };

  return (
    <Card className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 backdrop-blur-md text-zinc-100">
      <CardContent className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              <span>SHORT-TERM SEISMIC OUTLOOK · {oefForecast?.modelVersion ?? "ETAS-i v1.2"}</span>
              {scenarioLabel && (
                <span className="px-1.5 py-0.2 rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B] text-[9px] font-semibold">
                  {scenarioLabel}
                </span>
              )}
            </div>
            <h2 className="text-lg font-medium text-white tracking-tight">
              Small &amp; Moderate Quake Forecast
            </h2>
            <p className="text-xs text-zinc-400 font-light">
              Live likelihood of felt tremors within 250 km of the Kopili Fault, calculated from recent seismic clustering.
            </p>
          </div>

          <span
            title="Prospective forecasts are recorded every 6 hours and automatically verified against observed 24h and 7d seismicity."
            className="px-2.5 py-1 rounded border border-white/10 bg-black/40 text-[10px] font-mono text-zinc-300 whitespace-nowrap self-start shrink-0"
          >
            {badgeText}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <ArcDial
            eyebrow="NEXT 24 HOURS · M3.0+"
            probPct={m3_24.probPct}
            title="Small Tremor (M3.0+)"
            meaning="Light shaking, mostly noticed indoors"
            expectedLabel={`Expected: ~${m3_24.expectedCount.toFixed(1)} tremors · 24h`}
          />
          <ArcDial
            eyebrow="NEXT 7 DAYS · M3.0+"
            probPct={m3_7.probPct}
            title="Weekly Small Tremors (M3.0+)"
            meaning="Routine weekly background activity in Assam–Meghalaya"
            expectedLabel={`Expected: ~${m3_7.expectedCount.toFixed(1)} tremors · 7d`}
          />
          <ArcDial
            eyebrow="NEXT 7 DAYS · M4.0+"
            probPct={m4_7.probPct}
            title="Moderate Quake (M4.0+)"
            meaning="Clearly felt across Guwahati, Shillong & Kopili"
            expectedLabel={`Expected: ~${m4_7.expectedCount.toFixed(1)} quakes · 7d`}
            isModerateQuake
          />
        </div>
      </CardContent>
    </Card>
  );
}
