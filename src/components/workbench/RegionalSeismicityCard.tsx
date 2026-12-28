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
  return new Date(ms).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).replace("am", "AM").replace("pm", "PM");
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
  colorClass: string;
} {
  if (stressModifierPct >= 6) {
    return { label: "Elevated Activity", colorClass: "text-[#FF2A36]" };
  }
  if (stressModifierPct >= 2) {
    return { label: "Mild Activity", colorClass: "text-[#F59E0B]" };
  }
  return { label: "Calm Background", colorClass: "text-[#00F0FF]" };
}

export default function RegionalSeismicityCard({
  seismicity,
  oefForecast,
  isLoading = false,
}: RegionalSeismicityCardProps) {
  const events14d = seismicity?.events14d ?? 0;
  const events48h = seismicity?.events48h ?? 0;
  const nearKopili = seismicity?.nearKopili100km ?? 0;
  const maxMag = seismicity?.maxMag14d ?? 0;
  const level = getTremorLevel(seismicity?.stressModifierPct ?? 0);
  const recentFive = seismicity?.recentEvents?.slice(0, 5) ?? [];
  const activeOef = oefForecast ?? seismicity?.oefForecast ?? null;

  const summaryText =
    isLoading && !seismicity
      ? "Checking the latest tremor readings from across Assam and Meghalaya."
      : events14d === 0
      ? "No measurable tremors were recorded within 250 km of the Kopili Fault over the past 14 days."
      : `${events48h} ${events48h === 1 ? "small tremor was" : "small tremors were"} recorded in the last 48 hours within 250 km of the Kopili Fault.${
          maxMag > 0 ? ` The strongest recent tremor was M${maxMag.toFixed(1)}.` : ""
        }`;

  return (
    <Card className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 backdrop-blur-md">
      <CardContent className="p-6 space-y-5">
        {/* Top Header Row — mirrors PlateVelocityCard */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div className="space-y-0.5">
            <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              LIVE EARTHQUAKE MONITOR
            </div>
            <h2 className="text-lg font-medium text-white tracking-tight">
              Recent Tremors Around Assam &amp; Meghalaya
            </h2>
          </div>

          <div className="flex items-center gap-2 font-mono">
            <span className="text-xl font-semibold text-white">
              {isLoading && !seismicity ? "—" : `${events14d} Tremors`}
            </span>
            <span className="text-[11px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded">
              Past 14 Days
            </span>
          </div>
        </div>

        {/* Clean 2-Column Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Plain-English Summary & 3 Hairline Rows */}
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs text-zinc-300 font-light leading-relaxed">
              {summaryText}
            </p>

            <div className="divide-y divide-white/[0.06] text-xs font-mono border-t border-b border-white/[0.06]">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-zinc-400 font-sans">Last 48 Hours</span>
                <span className="text-white font-medium">
                  {isLoading && !seismicity
                    ? "—"
                    : `${events48h} ${events48h === 1 ? "tremor" : "tremors"}`}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-zinc-400 font-sans">Near Kopili Fault</span>
                <span className="text-white font-medium">
                  {isLoading && !seismicity ? "—" : `${nearKopili} within 100 km`}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-zinc-400 font-sans">Ground Tremor Level</span>
                <span className={`font-medium ${level.colorClass}`}>
                  {isLoading && !seismicity ? "Checking…" : level.label}
                </span>
              </div>
            </div>

            {activeOef && (() => {
              const cleanDcfs =
                Math.abs(activeOef.dcfsTotalKpa) < 0.005 ? 0 : activeOef.dcfsTotalKpa;
              const dcfsText =
                cleanDcfs === 0
                  ? "0.00 kPa"
                  : `${cleanDcfs > 0 ? "+" : ""}${cleanDcfs.toFixed(2)} kPa`;
              return (
                <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                  <div
                    className="rounded-lg border border-white/[0.06] bg-black/40 px-2.5 py-2"
                    title="van der Elst (2021) b+ requires at least 10 consecutive positive-difference tremor pairs within 14 days."
                  >
                    <div className="text-zinc-500">b+ (14D)</div>
                    <div className="text-white font-semibold text-xs">
                      {activeOef.bPositive !== null
                        ? activeOef.bPositive.toFixed(2)
                        : "— (low n)"}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-black/40 px-2.5 py-2">
                    <div className="text-zinc-500">ΔCFS</div>
                    <div className="text-white font-semibold text-xs">
                      {dcfsText}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-black/40 px-2.5 py-2">
                    <div className="text-zinc-500">SH · DP</div>
                    <div className="text-white font-semibold text-xs">
                      {activeOef.shallowCount14d} · {activeOef.deepCount14d}
                    </div>
                  </div>
                </div>
              );
            })()}

            <p className="text-[11px] text-zinc-500">
              Live feed via NCS-India · EMSC · USGS · Updated every 15 mins
            </p>
          </div>

          {/* Right: 5 Most Recent Tremors */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-white/[0.06] bg-black/30 divide-y divide-white/[0.06]">
              {isLoading && !seismicity ? (
                <div className="p-4 space-y-3">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className="h-9 rounded-lg bg-zinc-800/40 animate-pulse"
                    />
                  ))}
                </div>
              ) : recentFive.length > 0 ? (
                recentFive.map((ev, idx) => (
                  <div
                    key={`${ev.timeUtc}-${ev.place}-${idx}`}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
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
                        <div className="text-[11px] text-zinc-400">
                          {ev.distKm.toFixed(0)} km away · {ev.depthKm.toFixed(0)} km deep
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-zinc-400 whitespace-nowrap shrink-0">
                      {formatTremorTime(ev.timeUtc)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="px-4 py-8 text-center text-xs text-zinc-500">
                  No recent tremors recorded near Assam &amp; Meghalaya right now.
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
