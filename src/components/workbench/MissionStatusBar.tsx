"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Compass } from "lucide-react";

interface MissionStatusBarProps {
  statusText: string;
  statusColor: string;
  riskPct: number;
  ttfDays: number;
  confidence?: number;
}

export default function MissionStatusBar({
  statusText,
  statusColor,
  riskPct,
  ttfDays,
  confidence,
}: MissionStatusBarProps) {
  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md mb-6">
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          {/* Left Context */}
          <div className="flex items-center gap-4">
            <div className="relative flex aspect-square size-12 rounded-full border border-white/10 before:absolute before:-inset-2 before:rounded-full before:border before:border-white/5 flex-shrink-0">
              <Compass className="m-auto size-5 text-zinc-300" strokeWidth={1.5} />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                <span>LIVE OBSERVATORY STATUS</span>
                <span>·</span>
                <span className="text-zinc-500">COMBINED SATELLITE RADAR</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white font-display">
                Kopili Fault Line Monitoring
              </h1>
              <p className="text-xs text-zinc-400 font-light">
                Continuous radar tracking of deep ground movements across the Assam–Meghalaya border.
              </p>
            </div>
          </div>

          {/* Right Metrics Strip */}
          <div className="flex items-center gap-6 pt-3 md:pt-0 border-t md:border-t-0 border-white/[0.08]">
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
                Current Risk
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold font-mono text-white">
                  {riskPct}%
                </span>
                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded border"
                  style={{
                    color: statusColor,
                    borderColor: `${statusColor}40`,
                    backgroundColor: `${statusColor}10`,
                  }}
                >
                  {statusText}
                </span>
              </div>
            </div>

            <div className="w-[1px] h-8 bg-white/10" />

            <div className="space-y-0.5">
              <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
                Expected Calm Period
              </div>
              <div className="text-2xl font-bold font-mono text-white">
                ~{Number(ttfDays).toFixed(1)} <span className="text-xs font-normal text-zinc-400">days</span>
              </div>
            </div>

            {typeof confidence === "number" && (
              <>
                <div className="w-[1px] h-8 bg-white/10 hidden sm:block" />
                <div className="space-y-0.5 hidden sm:block">
                  <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
                    System Confidence
                  </div>
                  <div className="text-2xl font-bold font-mono text-zinc-300">
                    {confidence.toFixed(1)}%
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}