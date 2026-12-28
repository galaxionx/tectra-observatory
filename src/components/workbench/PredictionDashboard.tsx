"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Activity } from "lucide-react";
import {
  deriveHazardStatus,
  type TelemetryHistoryPoint,
  type TelemetryMetrics,
} from "@/lib/telemetry-types";

export { default as MultiEngineAuditCard } from "@/components/workbench/MultiEngineAuditCard";

interface PredictionDashboardProps {
  riskPct: number;
  statusColor: string;
  explanation: string;
  metrics?: Partial<TelemetryMetrics>;
  telemetryHistory?: TelemetryHistoryPoint[];
}

export default function PredictionDashboard({
  riskPct,
  statusColor,
  explanation,
  metrics,
  telemetryHistory = [],
}: PredictionDashboardProps) {
  const norm = Math.max(0.06, Math.min(1, riskPct / 95));
  const peakY = 68 - norm * 46;
  const dipY = 82 + norm * 8;
  const baselineY = 85;

  const fallbackWavePath = `
    M 0 ${baselineY}
    C 45 ${baselineY}, 70 ${baselineY - 12 * norm}, 110 ${baselineY - 16 * norm}
    C 150 ${baselineY - 20 * norm}, 175 ${dipY}, 210 ${dipY}
    C 245 ${dipY}, 265 ${peakY}, 295 ${peakY}
    C 325 ${peakY}, 355 ${baselineY - 4}, 386 ${baselineY}
  `.replace(/\s+/g, " ").trim();

  const hasHistory = telemetryHistory.length >= 3;
  const sparkline = (() => {
    if (!hasHistory) {
      return {
        linePath: fallbackWavePath,
        areaPath: `${fallbackWavePath} L 386 110 L 0 110 Z`,
        minPct: 0,
        maxPct: 0,
      };
    }
    const vals = telemetryHistory.map((p) => p.macroProbability);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = Math.max(maxV - minV, 5.0);
    const pts = vals.map((v, i) => {
      const x = (i / Math.max(vals.length - 1, 1)) * 386;
      const y = 88 - ((v - minV) / span) * 64;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const linePath = `M ${pts.join(" L ")}`;
    const areaPath = `${linePath} L 386 110 L 0 110 Z`;
    return { linePath, areaPath, minPct: minV, maxPct: maxV };
  })();

  const hazardTier = deriveHazardStatus(riskPct);

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* CARD 1: Unified Risk Hero */}
      <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md flex-1 flex items-center justify-center">
        <CardContent className="relative m-auto size-fit pt-7 pb-7 text-center w-full px-5">
          <div className="relative flex h-24 w-64 items-center mx-auto">
            <svg
              className="absolute inset-0 size-full text-zinc-800 transition-colors duration-500"
              style={{ color: `${statusColor}33` }}
              viewBox="0 0 254 104"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M112.891 97.7022C140.366 97.0802 171.004 94.6715 201.087 87.5116C210.43 85.2881 219.615 82.6412 228.284 78.2473C232.198 76.3179 235.905 73.9942 239.348 71.3124C241.85 69.2557 243.954 66.7571 245.555 63.9408C249.34 57.3235 248.281 50.5341 242.498 45.6109C239.033 42.7237 235.228 40.2703 231.169 38.3054C219.443 32.7209 207.141 28.4382 194.482 25.534C184.013 23.1927 173.358 21.7755 162.64 21.2989C161.376 21.3512 160.113 21.181 158.908 20.796C158.034 20.399 156.857 19.1682 156.962 18.4535C157.115 17.8927 157.381 17.3689 157.743 16.9139C158.104 16.4588 158.555 16.0821 159.067 15.8066C160.14 15.4683 161.274 15.3733 162.389 15.5286C179.805 15.3566 196.626 18.8373 212.998 24.462C220.978 27.2494 228.798 30.4747 236.423 34.1232C240.476 36.1159 244.202 38.7131 247.474 41.8258C254.342 48.2578 255.745 56.9397 251.841 65.4892C249.793 69.8582 246.736 73.6777 242.921 76.6327C236.224 82.0192 228.522 85.4602 220.502 88.2924C205.017 93.7847 188.964 96.9081 172.738 99.2109C153.442 101.949 133.993 103.478 114.506 103.79C91.1468 104.161 67.9334 102.97 45.1169 97.5831C36.0094 95.5616 27.2626 92.1655 19.1771 87.5116C13.839 84.5746 9.1557 80.5802 5.41318 75.7725C-0.54238 67.7259 -1.13794 59.1763 3.25594 50.2827C5.82447 45.3918 9.29572 41.0315 13.4863 37.4319C24.2989 27.5721 37.0438 20.9681 50.5431 15.7272C68.1451 8.8849 86.4883 5.1395 105.175 2.83669C129.045 0.0992292 153.151 0.134761 177.013 2.94256C197.672 5.23215 218.04 9.01724 237.588 16.3889C240.089 17.3418 242.498 18.5197 244.933 19.6446C246.627 20.4387 247.725 21.6695 246.997 23.615C246.455 25.1105 244.814 25.5605 242.63 24.5811C230.322 18.9961 217.233 16.1904 204.117 13.4376C188.761 10.3438 173.2 8.36665 157.558 7.52174C129.914 5.70776 102.154 8.06792 75.2124 14.5228C60.6177 17.8788 46.5758 23.2977 33.5102 30.6161C26.6595 34.3329 20.4123 39.0673 14.9818 44.658C12.9433 46.8071 11.1336 49.1622 9.58207 51.6855C4.87056 59.5336 5.61172 67.2494 11.9246 73.7608C15.2064 77.0494 18.8775 79.925 22.8564 82.3236C31.6176 87.7101 41.3848 90.5291 51.3902 92.5804C70.6068 96.5773 90.0219 97.7419 112.891 97.7022Z"
                fill="currentColor"
              />
            </svg>
            <span
              className="mx-auto block w-fit text-5xl font-semibold font-mono tracking-tight transition-colors duration-500"
              style={{ color: statusColor }}
            >
              {riskPct.toFixed(1)}%
            </span>
          </div>

          <h2 className="mt-4 text-center text-xl font-medium text-white tracking-tight">
            {hazardTier === "NORMAL" ? "Normal & Stable Ground" : hazardTier === "ADVISORY" ? "Minor Ground Creep Detected" : "Elevated Risk of Ground Movement"}
          </h2>
          <p className="mt-2 text-center text-xs text-zinc-400 font-light leading-relaxed max-w-sm mx-auto">
            {explanation}
          </p>

          {typeof metrics?.confidence === "number" && (
            <div className="mt-3 text-[11px] font-mono text-zinc-500">
              Confidence Level: <span className="text-zinc-300 font-semibold">{metrics.confidence.toFixed(1)}%</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* CARD 2: Underground Stress Waveform / Live 14-Day History Sparkline */}
      <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md">
        <CardContent className="pt-6 pb-6">
          <div className="w-full h-28 overflow-hidden rounded-lg">
            <svg
              className="w-full h-full"
              viewBox="0 0 386 110"
              preserveAspectRatio="none"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="strainGradient" x1="0" y1="0" x2="0" y2="110" gradientUnits="userSpaceOnUse">
                  <stop stopColor={statusColor} stopOpacity="0.32" />
                  <stop offset="1" stopColor={statusColor} stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <path d={sparkline.areaPath} fill="url(#strainGradient)" />
              <path
                d={sparkline.linePath}
                stroke={statusColor}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <line x1="0" y1={baselineY} x2="386" y2={baselineY} stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
            </svg>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-medium text-white tracking-tight flex items-center gap-2">
              <Activity className="size-4 text-zinc-400" strokeWidth={1.5} />
              <span>Subsurface Fault Stress</span>
            </h2>
            {hasHistory && (
              <span className="text-[10px] font-mono text-zinc-400">
                14D RANGE: {sparkline.minPct.toFixed(1)}% – {sparkline.maxPct.toFixed(1)}%
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-400 font-light leading-relaxed">
            {hasHistory
              ? `Live hourly history across the past ${telemetryHistory.length} recorded UTC hours with topographic delay filtered out.`
              : "Shows physical stress building up deep underground. Natural mountain weather is filtered out so it does not cause false alarms."}
          </p>

          {(typeof metrics?.scarpDelayMm === "number" || typeof metrics?.temporalCreepMm === "number") && (
            <div className="mt-3 pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-2 text-[11px] font-mono text-zinc-400">
              <div>
                Mountain Weather Effect:{" "}
                <span className="text-zinc-200 font-semibold">{metrics.scarpDelayMm?.toFixed(1) ?? "0.0"} mm</span>
              </div>
              <div className="text-right">
                Actual Ground Shift:{" "}
                <span className="text-zinc-200 font-semibold">{metrics.temporalCreepMm?.toFixed(2) ?? "0.00"} mm</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
