"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type InSARStage = "pass1" | "pass2" | "interferogram";

interface DualPassControlProps {
  stage: InSARStage;
  onStageChange: (stage: InSARStage) => void;
  className?: string;
}

export default function DualPassControl({
  stage,
  onStageChange,
  className,
}: DualPassControlProps) {
  return (
    <div className={cn("flex flex-col items-start gap-3 my-6 w-full max-w-xl", className)}>
      {/* Human-Friendly 3-Step Timeline Dock */}
      <div className="inline-flex p-1 rounded-xl bg-[#060A10]/90 border border-[#192233] backdrop-blur-md shadow-lg flex-wrap gap-1">
        <button
          type="button"
          onClick={() => onStageChange("pass1")}
          className={cn(
            "px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-2",
            stage === "pass1"
              ? "bg-[#192233] text-white shadow-sm"
              : "text-[#8A99AD] hover:text-white"
          )}
        >
          <span
            className={cn(
              "w-1.5 h-1.5 rounded-full transition-opacity",
              stage === "pass1" ? "bg-[#00F0FF] shadow-[0_0_8px_#00F0FF]" : "bg-[#8A99AD]/40"
            )}
          />
          <span>1. Day 0 (Scan)</span>
        </button>

        <button
          type="button"
          onClick={() => onStageChange("pass2")}
          className={cn(
            "px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-2",
            stage === "pass2"
              ? "bg-[#192233] text-white shadow-sm"
              : "text-[#8A99AD] hover:text-white"
          )}
        >
          <span
            className={cn(
              "w-1.5 h-1.5 rounded-full transition-opacity",
              stage === "pass2" ? "bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]" : "bg-[#8A99AD]/40"
            )}
          />
          <span>2. Day 12 (Shift)</span>
        </button>

        <button
          type="button"
          onClick={() => onStageChange("interferogram")}
          className={cn(
            "px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-2",
            stage === "interferogram"
              ? "bg-[#FF2A36]/20 border border-[#FF2A36]/40 text-white shadow-[0_0_12px_rgba(255,42,54,0.3)]"
              : "text-[#8A99AD] hover:text-white border border-transparent"
          )}
        >
          <span
            className={cn(
              "w-1.5 h-1.5 rounded-full transition-all",
              stage === "interferogram"
                ? "bg-[#FF2A36] shadow-[0_0_8px_#FF2A36]"
                : "bg-[#8A99AD]/40"
            )}
          />
          <span>3. Radar Comparison</span>
        </button>
      </div>

      {/* Clean Editorial Caption — No HUD codes, completely human-readable */}
      <div className="text-xs text-[#8A99AD] font-sans leading-relaxed pl-1 max-w-lg transition-all duration-300">
        {stage === "pass1" && (
          <p>
            <strong className="text-[#00F0FF] font-medium">Initial Baseline:</strong>{" "}
            NISAR scans the exact elevation of the Kopili fault corridor on Day 0 to set the reference map.
          </p>
        )}
        {stage === "pass2" && (
          <p>
            <strong className="text-[#F59E0B] font-medium">Tectonic Creep:</strong>{" "}
            Over 12 days, invisible tectonic strain accumulates deep within the Himalayan fault boundary.
          </p>
        )}
        {stage === "interferogram" && (
          <p>
            <strong className="text-white font-medium">Shift Detected:</strong>{" "}
            By comparing both scans, NISAR exposes subtle ground motion as continuous rainbow contour ripples.
          </p>
        )}
      </div>
    </div>
  );
}