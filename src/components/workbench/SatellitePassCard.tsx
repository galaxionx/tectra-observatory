"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Clock } from "lucide-react";

export default function SatellitePassCard() {
  const [selectedSat, setSelectedSat] = useState<"nisar" | "sentinel">("nisar");
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const periodSec = selectedSat === "nisar" ? 12 * 3600 : 9.6 * 3600;
      const currentSec =
        (now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds()) % periodSec;
      const remainingSec = Math.floor(periodSec - currentSec);

      const hours = Math.floor(remainingSec / 3600);
      const minutes = Math.floor((remainingSec % 3600) / 60);
      const seconds = remainingSec % 60;

      setCountdown({ hours, minutes, seconds });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [selectedSat]);

  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md flex flex-col justify-between">
      <CardContent className="p-6 space-y-5">
        {/* Header Strip */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="space-y-0.5">
            <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              ORBITAL RADAR PATROL
            </div>
            <h3 className="text-base font-medium text-white tracking-tight">
              Satellites Scanning Over Northeast India
            </h3>
          </div>

          <div className="inline-flex p-0.5 rounded-lg bg-zinc-900 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setSelectedSat("nisar")}
              className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                selectedSat === "nisar"
                  ? "bg-zinc-800 text-[#00F0FF] shadow-sm font-semibold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              NASA (NISAR · 12d)
            </button>
            <button
              type="button"
              onClick={() => setSelectedSat("sentinel")}
              className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                selectedSat === "sentinel"
                  ? "bg-zinc-800 text-white shadow-sm font-semibold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Europe (S1-C/D · 6d)
            </button>
          </div>
        </div>

        {/* Vertically Spacious Dual-Orbit Graphic (h-64) */}
        <div className="relative w-full h-64 rounded-xl bg-[#03060C] border border-white/10 overflow-hidden select-none">
          <svg
            className="w-full h-full"
            viewBox="0 0 340 220"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <radialGradient id="earthGlowGrad" cx="170" cy="250" r="150" gradientUnits="userSpaceOnUse">
                <stop offset="0.65" stopColor="#0284C7" stopOpacity="0.45" />
                <stop offset="0.88" stopColor="#00F0FF" stopOpacity="0.18" />
                <stop offset="1" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="planetBodyGrad" x1="170" y1="140" x2="170" y2="220" gradientUnits="userSpaceOnUse">
                <stop stopColor="#0F172A" />
                <stop offset="1" stopColor="#020617" />
              </linearGradient>
              <linearGradient id="nisarBeamGrad" x1="220" y1="56" x2="170" y2="168" gradientUnits="userSpaceOnUse">
                <stop stopColor="#00F0FF" stopOpacity="0.32" />
                <stop offset="1" stopColor="#00F0FF" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="sentinelBeamGrad" x1="115" y1="92" x2="170" y2="168" gradientUnits="userSpaceOnUse">
                <stop stopColor="#E2E8F0" stopOpacity="0.25" />
                <stop offset="1" stopColor="#E2E8F0" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Glowing Earth Curvature */}
            <path d="M -20 220 Q 170 110 360 220 Z" fill="url(#earthGlowGrad)" />
            <path
              d="M -20 220 Q 170 128 360 220 Z"
              fill="url(#planetBodyGrad)"
              stroke="#00F0FF"
              strokeWidth="1.5"
              strokeOpacity="0.6"
            />

            {/* Kopili Fault Ground Target Anchor */}
            <circle cx="170" cy="168" r="4" fill="#00F0FF" />
            <circle cx="170" cy="168" r="9" stroke="#00F0FF" strokeWidth="0.8" opacity="0.6">
              <animate attributeName="r" values="4;12;4" dur="2s" repeatCount="indefinite" />
            </circle>
            <text x="170" y="190" fill="#E2E8F0" fontSize="9" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">
              KOPILI FAULT GROUND TARGET (ASSAM)
            </text>

            {/* LOWER ORBIT TRACK: Sentinel-1 (693 km) */}
            <path
              d="M 15 130 Q 170 52 325 130"
              stroke={selectedSat === "sentinel" ? "#38BDF8" : "rgba(255,255,255,0.22)"}
              strokeWidth={selectedSat === "sentinel" ? "1.8" : "1"}
              strokeDasharray="4 3"
              strokeOpacity={selectedSat === "sentinel" ? 0.9 : 0.4}
            />

            {/* HIGHER ORBIT TRACK: NISAR (747 km) */}
            <path
              d="M 15 95 Q 170 18 325 95"
              stroke={selectedSat === "nisar" ? "#00F0FF" : "rgba(255,255,255,0.22)"}
              strokeWidth={selectedSat === "nisar" ? "1.8" : "1"}
              strokeDasharray="5 3"
              strokeOpacity={selectedSat === "nisar" ? 0.9 : 0.4}
            />

            {/* Radar Conical Beam */}
            {selectedSat === "nisar" ? (
              <polygon points="220,56 142,168 198,168" fill="url(#nisarBeamGrad)" />
            ) : (
              <polygon points="115,92 142,168 198,168" fill="url(#sentinelBeamGrad)" />
            )}

            {/* Spacecraft 1: Sentinel-1 (Lower 693 km Track) */}
            <g
              transform="translate(115, 92)"
              className={`transition-opacity duration-300 ${selectedSat === "sentinel" ? "opacity-100" : "opacity-40"}`}
            >
              <rect x="-6" y="-3.5" width="12" height="7" fill="#CBD5E1" rx="1" />
              <line x1="-14" y1="0" x2="-6" y2="0" stroke="#38BDF8" strokeWidth="2.5" />
              <line x1="6" y1="0" x2="14" y2="0" stroke="#38BDF8" strokeWidth="2.5" />
              <text x="0" y="-8" fill="#ffffff" fontSize="8" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">
                Sentinel-1C/D (693 km)
              </text>
            </g>

            {/* Spacecraft 2: NISAR (Higher 747 km Track) */}
            <g
              transform="translate(220, 56)"
              className={`transition-opacity duration-300 ${selectedSat === "nisar" ? "opacity-100" : "opacity-40"}`}
            >
              <rect x="-7" y="-4.5" width="14" height="9" fill="#00F0FF" rx="1.5" />
              <line x1="-17" y1="0" x2="-7" y2="0" stroke="#F59E0B" strokeWidth="3" />
              <line x1="7" y1="0" x2="17" y2="0" stroke="#F59E0B" strokeWidth="3" />
              {/* Parabolic Radar Dish */}
              <path d="M -10 6 Q 0 11 10 6" stroke="#00F0FF" strokeWidth="2.2" fill="none" />
              <text x="0" y="-9" fill="#00F0FF" fontSize="8.5" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">
                NISAR (747 km)
              </text>
            </g>
          </svg>

          <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded bg-black/85 border border-white/10 text-[10px] font-mono text-zinc-300 flex items-center gap-1.5 backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-[#00F0FF] animate-pulse" />
            <span>Scanning Altitude: {selectedSat === "nisar" ? "747 km above Earth" : "693 km above Earth"}</span>
          </div>
        </div>

        {/* Live Countdown Clock */}
        <div className="flex items-center justify-between pt-1">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-400">
              <Clock className="size-3.5 text-zinc-500" />
              <span>EST. NOMINAL REVISIT CYCLE:</span>
            </div>
            <div className="text-xl font-bold font-mono text-white tracking-tight">
              {String(countdown.hours).padStart(2, "0")}h {String(countdown.minutes).padStart(2, "0")}m {String(countdown.seconds).padStart(2, "0")}s
            </div>
            <div className="text-[10px] font-mono text-zinc-500">
              Illustrative cadence · {selectedSat === "nisar" ? "NISAR 12-day repeat" : "Sentinel-1C/D 6-day dual constellation"}
            </div>
          </div>

          <div className="text-right text-xs font-mono space-y-0.5">
            <div className="text-zinc-500">COVERAGE AREA</div>
            <div className="text-zinc-200 font-semibold">
              {selectedSat === "nisar" ? "242 km wide" : "250 km wide"}
            </div>
          </div>
        </div>

        <p className="text-xs text-zinc-300 font-light leading-relaxed">
          {selectedSat === "nisar"
            ? "NASA–ISRO NISAR (12-day repeat) uses long 24 cm L-band radar conditioned on Copernicus GLO-30 DEM slope to penetrate forest canopy and isolate bedrock displacement."
            : "Europe's Sentinel-1C/D dual constellation (6-day repeat) provides C-band surface cross-verification alongside the 15-minute NCS-India · EMSC · USGS seismic pulse."}
        </p>
      </CardContent>
    </Card>
  );
}