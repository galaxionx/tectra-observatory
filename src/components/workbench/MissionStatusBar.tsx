"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Compass } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PresetMode } from "@/components/workbench/ScenarioSelector";

export type WorkbenchTab = "overview" | "seismicity" | "orbital";

interface MissionStatusBarProps {
  statusText: string;
  statusColor: string;
  riskPct: number;
  ttfDays: number;
  confidence?: number;
  preset: PresetMode;
  onPresetChange: (mode: PresetMode) => void;
  simulatedSlip: number;
  onSlipChange: (val: number) => void;
  activeTab: WorkbenchTab;
  onTabChange: (tab: WorkbenchTab) => void;
  events14d?: number;
  orbitalBadge?: string;
}

export default function MissionStatusBar({
  statusText,
  statusColor,
  riskPct,
  ttfDays,
  confidence,
  preset,
  onPresetChange,
  simulatedSlip,
  onSlipChange,
  activeTab,
  onTabChange,
  events14d = 0,
  orbitalBadge = "V6 LIVE",
}: MissionStatusBarProps) {
  const shortStatus =
    statusText.toLowerCase().includes("critical")
      ? "Critical"
      : statusText.toLowerCase().includes("advisory") ||
        statusText.toLowerCase().includes("elevated") ||
        statusText.toLowerCase().includes("pre-rupture")
      ? "Advisory"
      : "Nominal";

  return (
    <Card className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 backdrop-blur-md text-zinc-100 mb-6">
      <CardContent className="p-0">
        {/* Row 1: Identity + 3 Prominent KPI Stat Blocks */}
        <div className="px-6 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative flex aspect-square size-12 rounded-full border border-white/10 before:absolute before:-inset-1.5 before:rounded-full before:border before:border-white/5 flex-shrink-0">
              <Compass className="m-auto size-5 text-zinc-300" strokeWidth={1.5} />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider truncate">
                LIVE OBSERVATORY STATUS · COMBINED SATELLITE RADAR
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-white font-display truncate">
                Kopili Fault Corridor
              </h1>
              <div className="text-xs text-zinc-400">
                Assam–Meghalaya · 25.75°N, 92.25°E
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/10 pt-3 lg:pt-0 border-t lg:border-t-0 border-white/[0.08] shrink-0">
            <div className="pr-5 sm:pr-6 space-y-1">
              <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                Current Risk
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-2xl font-mono font-semibold text-white leading-none">
                  {riskPct.toFixed(1)}%
                </span>
                <span
                  className="text-[11px] font-mono px-2 py-0.5 rounded border leading-none"
                  style={{
                    color: statusColor,
                    borderColor: `${statusColor}45`,
                    backgroundColor: `${statusColor}14`,
                  }}
                >
                  {shortStatus}
                </span>
              </div>
            </div>

            <div className="px-5 sm:px-6 space-y-1">
              <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                Expected Calm Period
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-mono font-semibold text-white leading-none">
                  ~{Number(ttfDays).toFixed(1)}
                </span>
                <span className="text-xs text-zinc-400">days</span>
              </div>
            </div>

            <div className="pl-5 sm:pl-6 space-y-1">
              <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                System Confidence
              </div>
              <div className="text-2xl font-mono font-semibold text-white leading-none">
                {typeof confidence === "number" ? `${confidence.toFixed(1)}%` : "—"}
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Unified Control Strip (Tabs Left, Scenario Pills Right) */}
        <div className="border-t border-white/[0.07] px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: "overview", label: "Overview", badge: null },
                {
                  id: "seismicity",
                  label: "Seismicity & Depth",
                  badge: events14d > 0 ? String(events14d) : null,
                },
                {
                  id: "orbital",
                  label: "Orbital & Geodesy",
                  badge: orbitalBadge,
                },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={cn(
                    "relative px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-2 transition-colors cursor-pointer",
                    active
                      ? "bg-white/[0.07] text-white"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03]"
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={cn(
                        "px-1.5 py-0.2 rounded font-mono text-[9.5px] border",
                        tab.id === "orbital"
                          ? "border-[#00F0FF]/30 bg-[#00F0FF]/10 text-[#00F0FF]"
                          : active
                          ? "border-white/20 bg-white/10 text-zinc-200"
                          : "border-white/10 bg-black/40 text-zinc-400"
                      )}
                    >
                      {tab.badge}
                    </span>
                  )}
                  {active && (
                    <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#00F0FF]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="inline-flex shrink-0 p-0.5 rounded-xl bg-zinc-900/90 border border-white/10 text-xs">
            {(
              [
                { id: "today", label: "Live Baseline" },
                { id: "historical_2021", label: "2021 M6.0 Replay" },
                { id: "simulate", label: "Stress Test" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onPresetChange(opt.id)}
                className={cn(
                  "px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer",
                  preset === opt.id
                    ? "bg-zinc-800 text-white shadow-sm"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conditional Row 3: Fault-Slip Stress Injection Slider */}
        {preset === "simulate" && (
          <div className="px-6 py-3 border-t border-white/[0.06] bg-black/30 space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-zinc-300 font-medium">Simulated Fault Slip</span>
              <span className="font-mono text-[#00F0FF] text-xs font-semibold">
                +{simulatedSlip.toFixed(1)} mm
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              step="0.5"
              value={simulatedSlip}
              onChange={(e) => onSlipChange(parseFloat(e.target.value))}
              className="w-full accent-[#00F0FF] cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
            />
            <div className="flex justify-between text-[10px] font-mono text-zinc-500">
              <span>0 mm (Rest)</span>
              <span>25 mm (Interseismic Creep)</span>
              <span>50 mm (Rupture Limit)</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
