"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { OefForecast, RegionalSeismicity } from "@/lib/telemetry-types";

interface RegionalSeismicityCardProps {
  seismicity: RegionalSeismicity | null;
  oefForecast?: OefForecast | null;
  isLoading?: boolean;
}

function formatTremorTime(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  return new Date(ms)
    .toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    })
    .replace("am", "AM")
    .replace("pm", "PM");
}

function getMagBadgeStyle(mag: number): string {
  if (mag >= 4.5) {
    return "text-[#FF2A36] border-[#FF2A36]/30 bg-[#FF2A36]/10";
  }
  if (mag >= 3.5) {
    return "text-[#F59E0B] border-[#F59E0B]/30 bg-[#F59E0B]/10";
  }
  return "text-[#00F0FF] border-[#00F0FF]/30 bg-[#00F0FF]/10";
}

function getTremorLevel(stressModifierPct: number): {
  label: string;
  className: string;
} {
  if (stressModifierPct >= 6) {
    return {
      label: "Elevated Activity",
      className: "text-[#FF2A36] border-[#FF2A36]/30 bg-[#FF2A36]/10",
    };
  }
  if (stressModifierPct >= 2) {
    return {
      label: "Mild Activity",
      className: "text-[#F59E0B] border-[#F59E0B]/30 bg-[#F59E0B]/10",
    };
  }
  return {
    label: "Nominal",
    className: "text-[#00F0FF] border-[#00F0FF]/25 bg-[#00F0FF]/10",
  };
}

export default function RegionalSeismicityCard({
  seismicity,
  oefForecast,
  isLoading = false,
}: RegionalSeismicityCardProps) {
  const events14d = seismicity?.events14d ?? 0;
  const events48h = seismicity?.events48h ?? 0;
  const nearKopili = seismicity?.nearKopili100km ?? 0;
  const level = getTremorLevel(seismicity?.stressModifierPct ?? 0);
  const allRecent = seismicity?.recentEvents ?? [];
  const visibleSix = allRecent.slice(0, 6);
  const extraCount = Math.max(0, events14d - visibleSix.length);
  const activeOef = oefForecast ?? seismicity?.oefForecast ?? null;

  const bPlusDisplay =
    activeOef?.bPlusN50 !== undefined && activeOef?.bPlusN50 !== null
      ? activeOef.bPlusN50
      : activeOef?.bPositive !== undefined && activeOef?.bPositive !== null
      ? activeOef.bPositive
      : null;

  const deltaBVal =
    activeOef?.deltaBPlusN !== undefined && activeOef?.deltaBPlusN !== null
      ? Math.abs(activeOef.deltaBPlusN) < 0.005
        ? 0
        : activeOef.deltaBPlusN
      : null;

  const faultStressState = (() => {
    if (bPlusDisplay === null) {
      return { label: "Calibrating", colorClass: "text-zinc-300" };
    }
    if (bPlusDisplay < 0.85) {
      return { label: "High", colorClass: "text-[#FF2A36]" };
    }
    if (bPlusDisplay < 1.0) {
      return { label: "Elevated", colorClass: "text-[#F59E0B]" };
    }
    if (bPlusDisplay <= 1.25) {
      return { label: "Normal", colorClass: "text-white" };
    }
    return { label: "Relaxed", colorClass: "text-[#00F0FF]" };
  })();

  const faultStressTrend =
    bPlusDisplay === null
      ? "Awaiting 50 quakes"
      : deltaBVal !== null && deltaBVal < -0.1
      ? "Rising · 50 quakes"
      : deltaBVal !== null && deltaBVal > 0.1
      ? "Easing · 50 quakes"
      : "Steady · 50 quakes";

  const faultStressTitle =
    bPlusDisplay !== null
      ? `Crustal stress index (van der Elst b+ = ${bPlusDisplay.toFixed(2)}, change ${
          deltaBVal !== null
            ? `${deltaBVal > 0 ? "+" : ""}${deltaBVal.toFixed(2)}`
            : "n/a"
        } over last 50 regional tremors). Lower b+ (< 0.90) means higher fault stress.`
      : "Crustal stress index (van der Elst b+) calibrates automatically once 12+ positive-difference tremor pairs are logged.";

  const peakRaw = activeOef?.peakDcfsKpa ?? activeOef?.dcfsTotalKpa ?? 0;
  const cleanDcfs = Math.abs(peakRaw) >= 0.05 ? peakRaw : 0;
  const dcfsTier =
    cleanDcfs >= 25
      ? { label: "High", colorClass: "text-[#FF2A36]" }
      : cleanDcfs >= 5
      ? { label: "Moderate", colorClass: "text-[#F59E0B]" }
      : cleanDcfs >= 0.05
      ? { label: "Low", colorClass: "text-[#00F0FF]" }
      : { label: "Calm", colorClass: "text-white" };
  const dcfsText =
    cleanDcfs === 0
      ? "Calm · 0.0 kPa"
      : `${dcfsTier.label} · ${cleanDcfs > 0 ? "+" : ""}${cleanDcfs.toFixed(1)} kPa`;
  const peakNodeShort = activeOef?.peakDcfsNode ?? "Kopili Core";
  const peakFaultName = activeOef?.peakDcfsFault ?? "Kopili";
  const peakFaultTitle = `Peak Coulomb stress shift (ΔCFS) on ${peakNodeShort} (${peakFaultName} fault) from recent M3.5+ quakes across 12 regional fault nodes.`;

  return (
    <Card className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 backdrop-blur-md text-zinc-100 h-full flex flex-col">
      <CardContent className="p-6 flex flex-col flex-1">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div className="space-y-0.5 min-w-0">
            <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              LIVE EARTHQUAKE MONITOR
            </div>
            <h2 className="text-lg font-medium text-white tracking-tight">
              Recent Tremors Around Assam &amp; Meghalaya
            </h2>
          </div>

          <div className="flex items-center gap-2 font-mono shrink-0">
            <span className="text-xl font-semibold text-white whitespace-nowrap">
              {isLoading && !seismicity ? "—" : `${events14d} Tremors`}
            </span>
            <span className="text-[10px] font-mono text-[#00F0FF] bg-[#00F0FF]/10 border border-[#00F0FF]/25 px-2 py-0.5 rounded whitespace-nowrap">
              Past 14 Days
            </span>
          </div>
        </div>

        {/* Compact 4-Column Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 font-mono">
          <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
            <div className="text-[9.5px] text-zinc-500 whitespace-nowrap">LAST 48 HOURS</div>
            <div className="text-sm font-semibold text-white whitespace-nowrap mt-0.5">
              {isLoading && !seismicity ? "—" : `${events48h} tremors`}
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
            <div className="text-[9.5px] text-zinc-500 whitespace-nowrap">NEAR KOPILI</div>
            <div className="text-sm font-semibold text-white whitespace-nowrap mt-0.5">
              {isLoading && !seismicity ? "—" : `${nearKopili} (<100 km)`}
            </div>
          </div>

          <div
            className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5 min-w-0"
            title={faultStressTitle}
          >
            <div className="text-[9.5px] text-zinc-500 whitespace-nowrap">FAULT STRESS</div>
            <div className={`text-sm font-semibold whitespace-nowrap mt-0.5 ${faultStressState.colorClass}`}>
              {faultStressState.label}
            </div>
            <div className="text-[11px] font-mono text-zinc-400 truncate">
              {faultStressTrend}
            </div>
          </div>

          <div
            className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5 min-w-0"
            title={peakFaultTitle}
          >
            <div className="text-[9.5px] text-zinc-500 whitespace-nowrap">FAULT PRESSURE</div>
            <div className={`text-sm font-semibold whitespace-nowrap mt-0.5 ${activeOef ? dcfsTier.colorClass : "text-white"}`}>
              {activeOef ? dcfsText : "—"}
            </div>
            {activeOef && (
              <div className="text-[11px] font-mono text-zinc-400 truncate" title={peakFaultTitle}>
                {peakNodeShort} · {activeOef.shallowCount14d} shallow, {activeOef.deepCount14d} deep
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Clean Tremor List (Latest 6) */}
        <div className="flex-1 my-4 space-y-2">
          {isLoading && !seismicity ? (
            <div className="space-y-2">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div key={idx} className="h-11 rounded-lg bg-zinc-800/40 animate-pulse" />
              ))}
            </div>
          ) : visibleSix.length > 0 ? (
            <>
              {visibleSix.map((ev, idx) => (
                <div
                  key={`${ev.timeUtc}-${ev.place}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-white/[0.06] bg-black/35"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded border font-mono text-xs font-semibold shrink-0 ${getMagBadgeStyle(ev.mag)}`}
                    >
                      M{ev.mag.toFixed(1)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">
                        {ev.place}
                      </div>
                      <div className="text-[11px] text-zinc-400 whitespace-nowrap">
                        {ev.distKm.toFixed(0)} km away · {ev.depthKm.toFixed(0)} km deep · {ev.source}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400 whitespace-nowrap shrink-0">
                    {formatTremorTime(ev.timeUtc)}
                  </span>
                </div>
              ))}
              {extraCount > 0 && (
                <div className="text-right text-[10px] font-mono text-zinc-500 pt-0.5">
                  +{extraCount} more recorded in past 14 days
                </div>
              )}
            </>
          ) : (
            <div className="px-4 py-10 text-center text-xs text-zinc-500 rounded-lg border border-white/[0.06] bg-black/30">
              No recent tremors recorded near Assam &amp; Meghalaya right now.
            </div>
          )}
        </div>

        {/* Bottom Footer Row */}
        <div className="mt-auto pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-500">
          <span>Feed: NCS-India · EMSC · USGS (15m pulse)</span>
          <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${level.className}`}>
            {isLoading && !seismicity ? "Checking…" : level.label}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
