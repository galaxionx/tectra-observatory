"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { SeismicEvent } from "@/lib/telemetry-types";

interface CrustalDepthCardProps {
  recentEvents?: SeismicEvent[];
}

function getDepthDotColor(mag: number): string {
  if (mag >= 5.0) return "#FF2A36";
  if (mag >= 3.5) return "#F59E0B";
  return "#00F0FF";
}

export default function CrustalDepthCard({
  recentEvents = [],
}: CrustalDepthCardProps) {
  const [depth, setDepth] = useState<number>(14.8);
  const [hoveredEv, setHoveredEv] = useState<SeismicEvent | null>(null);

  const tempC = Math.round(24 + depth * 20.5);
  const pressureMpa = Math.round(depth * 26.8);
  const isQuakeZone = depth >= 13.5 && depth <= 16.5;

  const layers = [
    {
      title: "Surface Soil & River Sand",
      color: "text-amber-200/90",
      desc: "Loose alluvial mud and river silt that gently dampens surface vibrations.",
    },
    {
      title: "Hard Granite Bedrock",
      color: "text-zinc-300",
      desc: "Solid crystalline granite basement under intense friction with zero elasticity.",
    },
    {
      title: "Earthquake Nucleation Zone",
      color: "text-[#FF2A36]",
      desc: "The locked seismogenic horizon where crustal friction accumulates and suddenly snaps.",
    },
    {
      title: "Lower Crust & Transition",
      color: "text-zinc-300",
      desc: "Warming crustal root above the 35 km shallow-crust vs. deep-slab boundary.",
    },
    {
      title: "Indo-Burmese Deep Slab",
      color: "text-[#00F0FF]",
      desc: "Subducting lithospheric slab (> 35 km) exhibiting weaker surface Coulomb coupling to Kopili.",
    },
  ];

  const currentLayer =
    depth < 3
      ? layers[0]
      : depth < 13.5
      ? layers[1]
      : depth <= 16.5
      ? layers[2]
      : depth <= 35
      ? layers[3]
      : layers[4];

  const depthToY = (d: number) => Math.min(244, Math.max(6, (d / 65) * 250));
  const distToX = (distKm: number) => Math.min(94, Math.max(6, 6 + (distKm / 250) * 88));
  const boundaryY = depthToY(35);

  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md flex flex-col justify-between">
      <CardContent className="p-6 space-y-5">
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

        <div className="grid grid-cols-12 gap-5 items-center">
          <div className="col-span-5 relative h-64 rounded-xl border border-white/10 bg-black/70 overflow-hidden select-none">
            <svg
              className="w-full h-full"
              viewBox="0 0 100 250"
              preserveAspectRatio="none"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="soilColGrad" x1="0" y1="0" x2="0" y2="12" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#4A3423" />
                  <stop offset="1" stopColor="#2E1F14" />
                </linearGradient>
                <linearGradient id="graniteColGrad" x1="0" y1="12" x2="0" y2="135" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#2A2E38" />
                  <stop offset="1" stopColor="#181B22" />
                </linearGradient>
                <linearGradient id="ductileColGrad" x1="0" y1="135" x2="0" y2="250" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#131926" />
                  <stop offset="1" stopColor="#070B12" />
                </linearGradient>
              </defs>

              <rect x="0" y="0" width="100" height={depthToY(3)} fill="url(#soilColGrad)" />
              <rect x="0" y="0" width="100" height="3" fill="#2E7D32" />
              <rect x="0" y={depthToY(3)} width="100" height={boundaryY - depthToY(3)} fill="url(#graniteColGrad)" />
              <rect
                x="0"
                y={depthToY(13.5)}
                width="100"
                height={depthToY(16.5) - depthToY(13.5)}
                fill="rgba(255,42,54,0.20)"
              />
              <rect x="0" y={boundaryY} width="100" height={250 - boundaryY} fill="url(#ductileColGrad)" />

              <line
                x1="28"
                y1="0"
                x2="16"
                y2={boundaryY}
                stroke={isQuakeZone ? "#FF2A36" : "#00F0FF"}
                strokeWidth={isQuakeZone ? "2.0" : "1.2"}
                strokeDasharray="4 2"
              />
              <line
                x1="0"
                y1={boundaryY}
                x2="100"
                y2={boundaryY}
                stroke="rgba(0,240,255,0.45)"
                strokeWidth="1.0"
                strokeDasharray="3 3"
              />
              <line
                x1="0"
                y1={depthToY(depth)}
                x2="100"
                y2={depthToY(depth)}
                stroke="#ffffff"
                strokeWidth="1.2"
                strokeDasharray="3 2"
                strokeOpacity="0.8"
              />

              {recentEvents.map((ev, idx) => {
                const cx = distToX(ev.distKm);
                const cy = depthToY(ev.depthKm);
                const color = getDepthDotColor(ev.mag);
                const r = Math.min(4.2, Math.max(2.0, 0.9 + ev.mag * 0.55));
                return (
                  <circle
                    key={`${ev.timeUtc}-${idx}`}
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={color}
                    fillOpacity={0.9}
                    stroke="#000000"
                    strokeWidth="0.6"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredEv(ev)}
                    onMouseLeave={() => setHoveredEv(null)}
                    onClick={() => setHoveredEv(ev)}
                  />
                );
              })}
            </svg>

            <span className="absolute top-1 right-1.5 text-[8px] font-mono text-zinc-400">0 km</span>
            <span className="absolute top-[22%] right-1.5 text-[8px] font-mono text-[#FF2A36] font-semibold">15 km</span>
            <span
              className="absolute left-1.5 right-1.5 -translate-y-full pb-0.5 text-[6.8px] leading-none font-mono text-[#00F0FF]/85 pointer-events-none truncate"
              style={{ top: `${(boundaryY / 250) * 100}%` }}
            >
              SHALLOW CRUST · DEEP SLAB (35 km)
            </span>
            <span className="absolute bottom-1 right-1.5 text-[8px] font-mono text-zinc-400">65 km</span>
            <span className="absolute bottom-1 left-1.5 text-[7.5px] font-mono text-zinc-500">0–250 km →</span>
          </div>

          <div className="col-span-7 space-y-4 font-mono">
            {hoveredEv ? (
              <div className="rounded-lg border border-white/10 bg-black/50 p-3 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold" style={{ color: getDepthDotColor(hoveredEv.mag) }}>
                    M{hoveredEv.mag.toFixed(1)} · {hoveredEv.source}
                  </span>
                  <span className="text-[10px] text-zinc-400">
                    {hoveredEv.depthKm <= 35 ? "SHALLOW CRUST" : "DEEP SLAB"}
                  </span>
                </div>
                <div className="font-sans text-xs text-white font-medium leading-snug">
                  {hoveredEv.place}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {hoveredEv.depthKm.toFixed(1)} km deep · {hoveredEv.distKm.toFixed(0)} km from Kopili
                </div>
              </div>
            ) : (
              <div>
                <div className="text-[10px] text-zinc-500 uppercase tracking-wider">ACTIVE ROCK LAYER</div>
                <div className={`text-base font-semibold tracking-tight ${currentLayer.color}`}>
                  {currentLayer.title}
                </div>
                <div className="text-xs text-zinc-400 font-sans mt-1.5 leading-relaxed">
                  {currentLayer.desc}
                </div>
              </div>
            )}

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
            <div className="text-[10px] text-zinc-500">
              {recentEvents.length > 0
                ? `${recentEvents.length} live 14d tremors plotted · hover dot for details`
                : "No live tremors currently plotted in 0–65 km slice"}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-500">PROBE DEPTH SLIDER</span>
            <span className="text-[#00F0FF] font-semibold">{depth.toFixed(1)} km</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="65.0"
            step="0.5"
            value={depth}
            onChange={(e) => setDepth(parseFloat(e.target.value))}
            className="w-full accent-[#00F0FF] cursor-pointer h-2 bg-zinc-800 rounded-lg appearance-none"
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[
            { label: "Topsoil", val: 1.5 },
            { label: "15 km Quake", val: 14.8 },
            { label: "35 km Slab", val: 35.0 },
            { label: "Deep 55 km", val: 55.0 },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setDepth(item.val)}
              className={`py-1.5 rounded-lg text-xs font-medium transition-colors border cursor-pointer ${
                Math.abs(depth - item.val) < 1.2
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
