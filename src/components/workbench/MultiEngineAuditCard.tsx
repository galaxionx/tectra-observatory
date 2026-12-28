"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, Radio, GitFork } from "lucide-react";
import {
  getStatusColor,
  type MultiEngineEntry,
  type SensorAttribution,
} from "@/lib/telemetry-types";

interface MultiEngineAuditCardProps {
  nisarStatus?: string;
  sentinelStatus?: string;
  multiEngine?: MultiEngineEntry[];
  sensorAttribution?: SensorAttribution;
}

export default function MultiEngineAuditCard({
  nisarStatus = "NORMAL (0.1%)",
  sentinelStatus = "NORMAL (0.1%)",
  multiEngine,
  sensorAttribution,
}: MultiEngineAuditCardProps) {
  const getStatusBadgeStyle = (status: string) => {
    const color = getStatusColor(status);
    return {
      color,
      borderColor: `${color}66`,
      backgroundColor: `${color}1A`,
    };
  };

  const trustSegments = (() => {
    if (!sensorAttribution) return [];
    const items = [
      {
        key: "nisar",
        value: Math.max(0, sensorAttribution.nisarLband),
        className: "bg-[#00F0FF] transition-all duration-500",
        title: `NASA Deep Radar: ${sensorAttribution.nisarLband}%`,
      },
      {
        key: "sentinel",
        value: Math.max(0, sensorAttribution.sentinelCband),
        className: "bg-zinc-300 transition-all duration-500",
        title: `European Surface Radar: ${sensorAttribution.sentinelCband}%`,
      },
      {
        key: "temporal",
        value: Math.max(0, sensorAttribution.temporalHead),
        className: "bg-[#F59E0B] transition-all duration-500",
        title: `Past History: ${sensorAttribution.temporalHead}%`,
      },
    ];
    const total = items.reduce((sum, item) => sum + item.value, 0);
    if (total <= 0) return [];
    return items
      .filter((item) => item.value > 0)
      .map((item) => ({ ...item, widthPct: (item.value / total) * 100 }));
  })();

  const formatEngineName = (name: string) => {
    if (name.includes("Consensus")) return "Combined Final Assessment";
    if (name.includes("NISAR") || name.includes("L-Band")) return "NASA–ISRO Deep Radar (L-Band)";
    if (name.includes("Sentinel") || name.includes("C-Band")) return "European Surface Radar (C-Band)";
    if (name.includes("Temporal") || name.includes("GRU")) return "Historical Movement Check";
    return name;
  };

  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md text-zinc-100">
      <CardContent className="pt-6 pb-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative flex aspect-square size-11 rounded-full border border-white/10 before:absolute before:-inset-1.5 before:rounded-full before:border before:border-white/5 flex-shrink-0">
              <Shield className="m-auto size-5 text-zinc-300" strokeWidth={1.5} />
            </div>
            <div className="space-y-0.5">
              <h2 className="text-base font-medium text-white tracking-tight">
                Multi-Satellite Cross-Check
              </h2>
              <p className="text-xs text-zinc-400 font-light">
                Comparing NASA and European radar observations
              </p>
            </div>
          </div>

          {sensorAttribution && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-400">
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <GitFork className="size-3 text-zinc-500" />
                  <span>Data Trust Share</span>
                </span>
                <span className="text-zinc-500 text-right truncate">
                  NASA: {sensorAttribution.nisarLband.toFixed(0)}% · Europe: {sensorAttribution.sentinelCband.toFixed(0)}% · History: {sensorAttribution.temporalHead.toFixed(0)}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden flex">
                {trustSegments.map((seg) => (
                  <div
                    key={seg.key}
                    style={{ width: `${seg.widthPct}%` }}
                    className={seg.className}
                    title={seg.title}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="relative rounded-xl border border-white/10 bg-black/40 p-4 space-y-3">
            <div className="flex gap-1.5 pb-2 border-b border-white/[0.06]">
              <span className="block size-2 rounded-full bg-white/20" />
              <span className="block size-2 rounded-full bg-white/20" />
              <span className="block size-2 rounded-full bg-white/20" />
              <span className="ml-auto font-mono text-[10px] text-zinc-500">
                INDEPENDENT RADAR AUDIT
              </span>
            </div>

            {multiEngine && multiEngine.length > 0 ? (
              multiEngine.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2 min-w-0">
                    <Radio className="size-3.5 text-zinc-400 shrink-0" />
                    <span className="text-zinc-300 truncate">{formatEngineName(item.engine)}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-white font-semibold">{item.probability.toFixed(1)}%</span>
                    <span
                      className="text-[9px] px-1.5 py-0.2 rounded border font-sans uppercase"
                      style={getStatusBadgeStyle(item.status)}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <>
                <div className="flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <Radio className="size-3.5 text-[#00F0FF]" />
                    <span className="text-zinc-200">NASA–ISRO Deep Radar (L-Band)</span>
                  </div>
                  <span className="text-[#00F0FF] font-semibold">{nisarStatus}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <Radio className="size-3.5 text-zinc-400" />
                    <span className="text-zinc-400">European Surface Radar (C-Band)</span>
                  </div>
                  <span className="text-zinc-400">{sentinelStatus}</span>
                </div>
              </>
            )}

            <div className="pt-2 border-t border-white/[0.06] grid grid-cols-2 gap-1 text-[10px] font-mono text-zinc-500">
              <div>Target: Kopili Fault Line</div>
              <div className="text-right">Depth: 15 km deep</div>
              <div>Accuracy: Millimeter Level</div>
              <div className="text-right">History: 3–8 Recent Passes</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
