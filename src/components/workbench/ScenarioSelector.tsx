"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type PresetMode = "today" | "historical_2021" | "simulate";

interface ScenarioSelectorProps {
  preset: PresetMode;
  onPresetChange: (mode: PresetMode) => void;
  simulatedSlip: number;
  onSlipChange: (val: number) => void;
}

export default function ScenarioSelector({
  preset,
  onPresetChange,
  simulatedSlip,
  onSlipChange,
}: ScenarioSelectorProps) {
  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md mb-6">
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-mono text-zinc-400">
            OBSERVATION SCENARIO
          </span>

          <div className="inline-flex p-0.5 rounded-xl bg-zinc-900 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => onPresetChange("today")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer",
                preset === "today"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-white"
              )}
            >
              Live Baseline
            </button>

            <button
              type="button"
              onClick={() => onPresetChange("historical_2021")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer",
                preset === "historical_2021"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-white"
              )}
            >
              2021 M6.0 Event Replay
            </button>

            <button
              type="button"
              onClick={() => onPresetChange("simulate")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer",
                preset === "simulate"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-white"
              )}
            >
              Stress Injection Test
            </button>
          </div>
        </div>

        {preset === "simulate" && (
          <div className="pt-3 border-t border-white/[0.08] space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-zinc-300 font-medium">
                Simulated Fault Slip
              </span>
              <span className="font-mono text-white text-xs font-semibold">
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
              className="w-full accent-white cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
            />
            <div className="flex justify-between text-[10px] font-mono text-zinc-500 pt-0.5">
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