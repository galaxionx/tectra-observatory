"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";

interface CrustalDepthCardProps {
  slipMm?: number;
  riskPct?: number;
}

export default function CrustalDepthCard({
  slipMm = 0,
  riskPct = 4,
}: CrustalDepthCardProps) {
  const [depth, setDepth] = useState<number>(14.8);

  const tempC = Math.round(24 + depth * 28.5);
  const pressureMpa = Math.round(depth * 26.8);
  const isQuakeZone = depth >= 13.5 && depth <= 16.5;

  const layers = [
    { title: "Surface Soil & River Sand", range: "0–3 km", color: "text-amber-200/90", desc: "Loose alluvial mud and river silt that gently dampens surface vibrations." },
    { title: "Hard Granite Bedrock", range: "3–13.5 km", color: "text-zinc-300", desc: "Solid crystalline granite basement under intense friction with zero elasticity." },
    { title: "Earthquake Nucleation Zone", range: "13.5–16.5 km", color: "text-[#FF2A36]", desc: "The locked seismogenic horizon where crustal friction accumulates and suddenly snaps." },
    { title: "Deep Hot Ductile Rock", range: "16.5–20 km", color: "text-zinc-400", desc: "Extreme underground temperatures cause deep rock to slowly flow like warm putty." },
  ];

  const currentLayer =
    depth < 3 ? layers[0] : depth < 13.5 ? layers[1] : depth <= 16.5 ? layers[2] : layers[3];

  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md flex flex-col justify-between">
      <CardContent className="p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="space-y-0.5">
            <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              UNDERGROUND STRATIGRAPHY
            </div>
            <h3 className="text-base font-medium text-white tracking-tight">
              Vertical Crustal Depth Slicer
            </h3>
          </div>
          <span className="text-xs font-mono font-semibold text-white px-2 py-0.5 rounded border border-white/10 bg-white/5">
            {depth.toFixed(1)} km Deep
          </span>
        </div>

        {/* Vertically Spacious Drill Core (h-64) */}
        <div className="grid grid-cols-12 gap-5 items-center">
          {/* Vertical Stratigraphic Core Column */}
          <div className="col-span-4 relative h-64 rounded-xl border border-white/10 bg-black/70 overflow-hidden select-none">
            <svg
              className="w-full h-full"
              viewBox="0 0 100 250"
              preserveAspectRatio="none"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="soilColGrad" x1="0" y1="0" x2="0" y2="35" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#4A3423" />
                  <stop offset="1" stopColor="#2E1F14" />
                </linearGradient>
                <linearGradient id="graniteColGrad" x1="0" y1="35" x2="0" y2="165" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#2A2E38" />
                  <stop offset="1" stopColor="#181B22" />
                </linearGradient>
                <linearGradient id="faultCoreGrad" x1="0" y1="165" x2="0" y2="205" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#661818" />
                  <stop offset="1" stopColor="#380C0C" />
                </linearGradient>
                <linearGradient id="ductileColGrad" x1="0" y1="205" x2="0" y2="250" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#1A0A0A" />
                  <stop offset="1" stopColor="#080202" />
                </linearGradient>
              </defs>

              {/* 0-3 km: Surface Alluvial Soil */}
              <rect x="0" y="0" width="100" height="36" fill="url(#soilColGrad)" />
              <rect x="0" y="0" width="100" height="3.5" fill="#2E7D32" />

              {/* 3-13.5 km: Granite Crust */}
              <rect x="0" y="36" width="100" height="130" fill="url(#graniteColGrad)" />
              <line x1="0" y1="36" x2="100" y2="36" stroke="rgba(255,255,255,0.12)" strokeDasharray="2 2" />

              {/* Fault Line Fracture Crack */}
              <line
                x1="65"
                y1="0"
                x2="35"
                y2="250"
                stroke={isQuakeZone ? "#FF2A36" : "#00F0FF"}
                strokeWidth={isQuakeZone ? "2.8" : "1.5"}
                strokeDasharray="4 2"
              />

              {/* 13.5-16.5 km: Nucleation Core (14.8 km) */}
              <rect x="0" y="166" width="100" height="40" fill="url(#faultCoreGrad)" />
              <line x1="0" y1="166" x2="100" y2="166" stroke="rgba(255,42,54,0.3)" strokeDasharray="2 2" />
              <circle cx="42" cy="186" r="18" fill="rgba(255,42,54,0.45)" />
              <circle cx="42" cy="186" r="4" fill="#FF2A36" stroke="#ffffff" strokeWidth="1" />

              {/* 16.5-20 km: Ductile Mantle */}
              <rect x="0" y="206" width="100" height="44" fill="url(#ductileColGrad)" />
              <line x1="0" y1="206" x2="100" y2="206" stroke="rgba(255,255,255,0.08)" strokeDasharray="2 2" />

              {/* Interactive Depth Needle */}
              {(() => {
                const markerY = Math.min(242, Math.max(6, (depth / 20) * 250));
                return (
                  <g>
                    <line x1="0" y1={markerY} x2="100" y2={markerY} stroke="#ffffff" strokeWidth="1.8" strokeDasharray="3 2" />
                    <circle cx="6" cy={markerY} r="3.5" fill="#ffffff" />
                  </g>
                );
              })()}
            </svg>

            {/* Clear Depth Graduations */}
            <span className="absolute top-1 right-1.5 text-[8.5px] font-mono text-zinc-400">0 km</span>
            <span className="absolute top-[28%] right-1.5 text-[8.5px] font-mono text-zinc-400">7 km</span>
            <span className="absolute top-[71%] right-1.5 text-[8.5px] font-mono text-[#FF2A36] font-bold">15 km</span>
            <span className="absolute bottom-1 right-1.5 text-[8.5px] font-mono text-zinc-400">20 km</span>
          </div>

          {/* Right Column: Active Layer Info & Telemetry */}
          <div className="col-span-8 space-y-4 font-mono">
            <div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">ACTIVE ROCK LAYER</div>
              <div className={`text-base font-semibold tracking-tight ${currentLayer.color}`}>
                {currentLayer.title}
              </div>
              <div className="text-xs text-zinc-400 font-sans mt-1.5 leading-relaxed">
                {currentLayer.desc}
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.08] grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-zinc-500 block">TEMPERATURE</span>
                <span className="text-white font-semibold text-sm">~{tempC}°C</span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 block">PRESSURE</span>
                <span className="text-white font-semibold text-sm">~{pressureMpa} MPa</span>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Depth Slider */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-500">PROBE DEPTH SLIDER</span>
            <span className="text-[#00F0FF] font-semibold">{depth.toFixed(1)} km</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="20.0"
            step="0.5"
            value={depth}
            onChange={(e) => setDepth(parseFloat(e.target.value))}
            className="w-full accent-[#00F0FF] cursor-pointer h-2 bg-zinc-800 rounded-lg appearance-none"
          />
        </div>

        {/* Preset Selector */}
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { label: "Topsoil", val: 1.5 },
            { label: "Granite", val: 7.0 },
            { label: "15 km Quake", val: 14.8 },
            { label: "Deep Rock", val: 19.0 },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setDepth(item.val)}
              className={`py-1.5 rounded-lg text-xs font-medium transition-colors border cursor-pointer ${
                Math.abs(depth - item.val) < 0.8
                  ? "bg-zinc-800 text-white border-white/20 font-semibold shadow-sm"
                  : "bg-black/30 text-zinc-400 border-white/5 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}