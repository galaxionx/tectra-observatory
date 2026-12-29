"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { OefForecast, RegionalSeismicity } from "@/lib/telemetry-types";

interface MobileQuakesTabProps {
  seismicity: RegionalSeismicity | null;
  oefForecast: OefForecast | null;
  isLoading?: boolean;
}

function getMagBadgeStyle(mag: number): string {
  if (mag >= 4.5) return "text-[#FF2A36] border-[#FF2A36]/35 bg-[#FF2A36]/10";
  if (mag >= 3.5) return "text-[#F59E0B] border-[#F59E0B]/35 bg-[#F59E0B]/10";
  return "text-[#00F0FF] border-[#00F0FF]/30 bg-[#00F0FF]/10";
}

function formatSourceShort(source: string): string {
  const s = source.toUpperCase();
  if (s.includes("NCS")) return "NCS";
  if (s.includes("EMSC")) return "EMSC";
  if (s.includes("USGS")) return "USGS";
  return source;
}

function formatRelativeTime(iso: string, nowMs: number): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts) || nowMs <= 0) return "Recent";
  const diffMin = Math.max(0, Math.round((nowMs - ts) / 60_000));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 48) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

export default function MobileQuakesTab({
  seismicity,
  oefForecast,
  isLoading = false,
}: MobileQuakesTabProps) {
  const [activeDetail, setActiveDetail] = useState<"stress" | "pressure" | null>(null);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    const id = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(id);
  }, [seismicity?.events14d]);

  const activeOef = oefForecast ?? seismicity?.oefForecast ?? null;
  const events48h = seismicity?.events48h ?? 0;
  const events14d = seismicity?.events14d ?? 0;
  const nearKopili = seismicity?.nearKopili100km ?? 0;
  const recentEvents = seismicity?.recentEvents ?? [];
  const visibleEvents = showAllEvents ? recentEvents : recentEvents.slice(0, 5);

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

  const faultStress = (() => {
    if (bPlusDisplay === null) return { label: "Calibrating", color: "text-zinc-300" };
    if (bPlusDisplay < 0.85) return { label: "High", color: "text-[#FF2A36]" };
    if (bPlusDisplay < 1.0) return { label: "Elevated", color: "text-[#F59E0B]" };
    if (bPlusDisplay <= 1.25) return { label: "Normal", color: "text-white" };
    return { label: "Relaxed", color: "text-[#00F0FF]" };
  })();

  const stressTrend =
    bPlusDisplay === null
      ? "Awaiting 50 quakes"
      : deltaBVal !== null && deltaBVal < -0.1
      ? "Rising · 50 quakes"
      : deltaBVal !== null && deltaBVal > 0.1
      ? "Easing · 50 quakes"
      : "Steady · 50 quakes";

  const peakRaw = activeOef?.peakDcfsKpa ?? activeOef?.dcfsTotalKpa ?? 0;
  const cleanDcfs = Math.abs(peakRaw) >= 0.05 ? peakRaw : 0;
  const pressureTier =
    cleanDcfs >= 25
      ? { label: "High", color: "text-[#FF2A36]" }
      : cleanDcfs >= 5
      ? { label: "Moderate", color: "text-[#F59E0B]" }
      : cleanDcfs >= 0.05
      ? { label: "Low", color: "text-[#00F0FF]" }
      : { label: "Calm", color: "text-zinc-200" };

  const shallowCount = activeOef?.shallowCount14d ?? recentEvents.filter((e) => e.depthKm <= 35).length;
  const deepCount = activeOef?.deepCount14d ?? recentEvents.filter((e) => e.depthKm > 35).length;
  const peakNode = activeOef?.peakDcfsNode ?? "Kopili Core";
  const peakFault = activeOef?.peakDcfsFault ?? "Kopili";

  // Clean 25 km shallow vs deep slab depth split
  const shallow25Count = recentEvents.filter((e) => e.depthKm <= 25).length;
  const deep25Count = recentEvents.filter((e) => e.depthKm > 25).length;
  const totalDepthCount = shallow25Count + deep25Count;
  const shallowPct = totalDepthCount > 0 ? (shallow25Count / totalDepthCount) * 100 : 0;
  const deepPct = totalDepthCount > 0 ? 100 - shallowPct : 0;
  const avgDepthKm =
    recentEvents.length > 0
      ? Math.round(recentEvents.reduce((sum, e) => sum + e.depthKm, 0) / recentEvents.length)
      : null;

  return (
    <div className="space-y-4">
      {/* Compact 3-Column Horizontal Stat Strip */}
      <section className="rounded-2xl border border-white/10 bg-zinc-950/70 px-4 py-3 grid grid-cols-3 divide-x divide-white/[0.07] text-center">
        <div className="px-1">
          <div className="text-[0.625rem] font-mono text-zinc-500">48h</div>
          <div className="text-lg font-mono font-semibold text-white mt-0.5 leading-none tabular-nums">
            {events48h}
          </div>
        </div>
        <div className="px-1">
          <div className="text-[0.625rem] font-mono text-zinc-500">{"<100 km"}</div>
          <div className="text-lg font-mono font-semibold text-white mt-0.5 leading-none tabular-nums">
            {nearKopili}
          </div>
        </div>
        <div className="px-1">
          <div className="text-[0.625rem] font-mono text-zinc-500">14d Total</div>
          <div className="text-lg font-mono font-semibold text-white mt-0.5 leading-none tabular-nums">
            {events14d}
          </div>
        </div>
      </section>

      {/* Fault Stress & Fault Pressure 2-Column Row */}
      <section className="grid grid-cols-2 gap-2.5">

        <button
          type="button"
          onClick={() =>
            setActiveDetail((prev) => (prev === "stress" ? null : "stress"))
          }
          className={`rounded-2xl border bg-zinc-950/80 backdrop-blur-md p-3.5 text-left transition-colors ${
            activeDetail === "stress" ? "border-white/25" : "border-white/10"
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[0.625rem] font-mono text-zinc-500 uppercase tracking-wider">
              FAULT STRESS
            </span>
            {activeDetail === "stress" ? (
              <ChevronUp className="w-3 h-3 text-zinc-400 shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 text-zinc-500 shrink-0" />
            )}
          </div>
          <div className={`mt-1.5 text-lg font-mono font-semibold leading-none ${faultStress.color}`}>
            {faultStress.label}
          </div>
          <div className="mt-1 text-[0.65625rem] font-mono text-zinc-400 truncate">
            {stressTrend}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveDetail((prev) => (prev === "pressure" ? null : "pressure"))
          }
          className={`rounded-2xl border bg-zinc-950/80 backdrop-blur-md p-3.5 text-left transition-colors ${
            activeDetail === "pressure" ? "border-white/25" : "border-white/10"
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[0.625rem] font-mono text-zinc-500 uppercase tracking-wider">
              FAULT PRESSURE
            </span>
            {activeDetail === "pressure" ? (
              <ChevronUp className="w-3 h-3 text-zinc-400 shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 text-zinc-500 shrink-0" />
            )}
          </div>
          <div className={`mt-1.5 text-lg font-mono font-semibold leading-none ${pressureTier.color}`}>
            {pressureTier.label}
          </div>
          <div className="mt-1 text-[0.65625rem] font-mono text-zinc-400 truncate tabular-nums">
            {cleanDcfs > 0 ? `+${cleanDcfs.toFixed(1)}` : "0.0"} kPa · {peakNode}
          </div>
        </button>
      </section>

      {/* Shared Full-Width Scientific Detail Drawer Below Symmetric 2x2 Grid */}
      {activeDetail === "stress" && (
        <div className="rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-[0.6875rem] font-mono text-zinc-300 leading-relaxed">
          {bPlusDisplay !== null ? (
            <>
              van der Elst b+ = <span className="text-white">{bPlusDisplay.toFixed(2)}</span> · Δb+ ={" "}
              <span className="text-white">
                {deltaBVal !== null ? `${deltaBVal > 0 ? "+" : ""}${deltaBVal.toFixed(2)}` : "n/a"}
              </span>{" "}
              over last 50 regional tremors. Values below 0.90 indicate tighter crustal stress.
            </>
          ) : (
            "Calibrates automatically once at least 12 positive-difference tremor pairs are logged."
          )}
        </div>
      )}

      {activeDetail === "pressure" && (
        <div className="rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-[0.6875rem] font-mono text-zinc-300 leading-relaxed">
          12-node peak ΔCFS ={" "}
          <span className="text-white">
            {cleanDcfs > 0 ? `+${cleanDcfs.toFixed(2)}` : "0.00"} kPa
          </span>{" "}
          on <span className="text-white">{peakNode}</span> ({peakFault}) · {shallowCount} shallow, {deepCount} deep events (14d).
        </div>
      )}

      {/* Minimalist Depth Split Card */}
      <section className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-white">Tremor Depth</h3>
          <span className="text-xs font-mono text-zinc-400 tabular-nums">
            {avgDepthKm !== null ? `Avg ${avgDepthKm} km` : "—"}
          </span>
        </div>

        <div className="h-2 w-full rounded-full overflow-hidden flex bg-white/[0.06]">
          {totalDepthCount > 0 && (
            <>
              <div
                className="h-full bg-[#00F0FF] transition-all duration-300"
                style={{ width: `${shallowPct.toFixed(1)}%` }}
              />
              <div
                className="h-full bg-[#8B5CF6] transition-all duration-300"
                style={{ width: `${deepPct.toFixed(1)}%` }}
              />
            </>
          )}
        </div>

        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-zinc-200">
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#00F0FF] shrink-0" />
            <span className="font-medium tabular-nums">{shallow25Count} Shallow</span>
            <span className="text-[0.65625rem] font-mono text-zinc-500">≤ 25 km</span>
          </div>
          <div className="flex items-center gap-1.5 text-zinc-300">
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#8B5CF6] shrink-0" />
            <span className="font-medium tabular-nums">{deep25Count} Deep slab</span>
            <span className="text-[0.65625rem] font-mono text-zinc-500">&gt; 25 km</span>
          </div>
        </div>
      </section>

      {/* Recent Tremors Feed (Capped to 5 by Default) */}
      <section className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-white">Recent Tremors</h3>
          <span className="text-[0.65625rem] font-mono text-zinc-400">
            {recentEvents.length} logged
          </span>
        </div>

        {isLoading && recentEvents.length === 0 ? (
          <div className="py-6 text-center text-xs font-mono text-zinc-500">
            Syncing NCS-India · EMSC · USGS...
          </div>
        ) : recentEvents.length === 0 ? (
          <div className="py-6 text-center text-xs font-mono text-zinc-500">
            No regional tremors reported in the active window.
          </div>
        ) : (
          <>
            <div className="divide-y divide-white/[0.06]">
              {visibleEvents.map((ev, idx) => (
                <div
                  key={`${ev.timeUtc}-${ev.mag}-${idx}`}
                  className="py-2.5 flex items-center gap-3 min-w-0"
                >
                  <span
                    className={`shrink-0 w-12 text-center py-1 rounded-lg border text-xs font-mono font-semibold tabular-nums ${getMagBadgeStyle(
                      ev.mag
                    )}`}
                  >
                    M{ev.mag.toFixed(1)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-zinc-100 truncate">
                      {ev.place || "Assam–Meghalaya"}
                    </div>
                    <div className="text-[0.65625rem] font-mono text-zinc-400 mt-0.5 truncate tabular-nums">
                      {Math.round(ev.distKm)} km · {ev.depthKm.toFixed(0)} km deep ·{" "}
                      {formatSourceShort(ev.source)}
                    </div>
                  </div>

                  <span className="shrink-0 text-[0.625rem] font-mono text-zinc-500 whitespace-nowrap">
                    {formatRelativeTime(ev.timeUtc, nowMs)}
                  </span>
                </div>
              ))}
            </div>

            {recentEvents.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllEvents((v) => !v)}
                className="w-full py-2 mt-1 rounded-xl border border-white/[0.08] bg-white/[0.025] text-[0.6875rem] font-mono text-zinc-300 active:bg-white/[0.06] transition-colors"
              >
                {showAllEvents ? "Show fewer" : `Show all ${recentEvents.length}`}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
