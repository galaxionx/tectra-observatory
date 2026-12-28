"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Download, CheckCircle2 } from "lucide-react";
import type { SensorHealth, TelemetryPayload } from "@/lib/telemetry-types";

interface TelemetrySyncCardProps {
  lastUpdated?: string;
  cycleSeconds?: number;
  livePayload?: TelemetryPayload | null;
  sensorHealth?: SensorHealth;
}

export default function TelemetrySyncCard({
  lastUpdated = "Scheduled Cycle",
  cycleSeconds = 235,
  livePayload,
  sensorHealth,
}: TelemetrySyncCardProps) {
  const [downloaded, setDownloaded] = useState(false);

  const nisarLive = sensorHealth?.nisarLive ?? livePayload?.sensorHealth?.nisarLive;
  const sentinelLive = sensorHealth?.sentinelLive ?? livePayload?.sensorHealth?.sentinelLive;

  const handleDownload = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(livePayload ?? { status: "NOMINAL", source: "TECTRA_V6" }, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `tectra_telemetry_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md">
      <CardContent className="p-5 space-y-4">
        {/* Header Strip */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-[#00F0FF] animate-pulse" />
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
              DATA FEED &amp; PIPELINE TELEMETRY
            </span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#00F0FF]/30 bg-[#00F0FF]/10 text-[#00F0FF]">
            V6 LIVE
          </span>
        </div>

        {/* Sensor Health Pills */}
        {(nisarLive !== undefined || sentinelLive !== undefined) && (
          <div className="flex items-center gap-2 text-[10px] font-mono">
            <span
              className={`px-2 py-0.5 rounded border ${
                nisarLive
                  ? "text-[#00F0FF] border-[#00F0FF]/30 bg-[#00F0FF]/10"
                  : "text-zinc-400 border-white/10 bg-white/5"
              }`}
            >
              NISAR V6 · {nisarLive ? "LIVE" : "OFFLINE"}
            </span>
            <span
              className={`px-2 py-0.5 rounded border ${
                sentinelLive
                  ? "text-[#10B981] border-[#10B981]/30 bg-[#10B981]/10"
                  : "text-zinc-400 border-white/10 bg-white/5"
              }`}
            >
              S1-C/D · {sentinelLive ? "LIVE" : "OFFLINE"}
            </span>
          </div>
        )}

        {/* Telemetry Micro Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs font-mono">
          <div className="space-y-0.5">
            <span className="text-[10px] text-zinc-500 uppercase block">PRIMARY SOURCE</span>
            <span className="text-zinc-200 font-medium truncate block">NASA Earthdata · ASF</span>
          </div>
          <div className="space-y-0.5 text-right">
            <span className="text-[10px] text-zinc-500 uppercase block">LAST UPDATED</span>
            <span className="text-zinc-200 font-medium truncate block" title={lastUpdated}>
              {lastUpdated || `Completed in ${cycleSeconds}s`}
            </span>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-zinc-500 uppercase block">SYNC CADENCE</span>
            <span className="text-zinc-200 font-medium">Daily Orbital · 15m Seismic</span>
          </div>
          <div className="space-y-0.5 text-right">
            <span className="text-[10px] text-zinc-500 uppercase block">INSPECTION TARGET</span>
            <span className="text-[#00F0FF] font-medium">Kopili Fault Corridor</span>
          </div>
        </div>

        {/* Export JSON Button */}
        <div className="pt-2 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={handleDownload}
            className="w-full py-2 px-3 rounded-lg border border-white/10 bg-black/40 hover:bg-zinc-900 text-xs font-mono text-zinc-300 hover:text-white transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {downloaded ? (
              <>
                <CheckCircle2 className="size-3.5 text-[#00F0FF]" />
                <span className="text-[#00F0FF]">Telemetry Snapshot Exported</span>
              </>
            ) : (
              <>
                <Download className="size-3.5 text-zinc-400" />
                <span>Export Prediction Snapshot (.json)</span>
              </>
            )}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}