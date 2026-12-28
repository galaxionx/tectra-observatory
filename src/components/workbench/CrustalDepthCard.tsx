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

const SVG_W = 600;
const SVG_H = 310;
const PAD_L = 16;
const PAD_R = 46;
const PAD_T = 12;
const PAD_B = 24;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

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
      desc: "Alluvial river silt damping surface vibration near the valley floor.",
    },
    {
      title: "Hard Granite Bedrock",
      color: "text-zinc-300",
      desc: "Rigid crystalline crust storing elastic stress under friction.",
    },
    {
      title: "Earthquake Nucleation Zone",
      color: "text-[#FF2A36]",
      desc: "Locked seismogenic zone (13.5–16.5 km) where Kopili friction ruptures.",
    },
    {
      title: "Lower Crust & Transition",
      color: "text-zinc-300",
      desc: "Warming crustal root sitting above the 35 km slab boundary.",
    },
    {
      title: "Indo-Burmese Deep Slab",
      color: "text-[#00F0FF]",
      desc: "Subducting slab (> 35 km) with weaker surface Coulomb coupling.",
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

  const depthToY = (d: number) => PAD_T + Math.min(PLOT_H, Math.max(0, (d / 65) * PLOT_H));
  const distToX = (distKm: number) => PAD_L + Math.min(PLOT_W, Math.max(0, (distKm / 250) * PLOT_W));
  const boundaryY = depthToY(35);

  return (
    <Card className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 backdrop-blur-md text-zinc-100 h-full flex flex-col">
      <CardContent className="p-6 flex flex-col flex-1 gap-4">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div className="space-y-0.5 min-w-0">
            <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider truncate">
              0–65 KM CRUSTAL DEPTH &amp; TREMOR PROFILE
            </div>
            <h2 className="text-lg font-medium text-white tracking-tight">
              Vertical Crustal Depth Slicer
            </h2>
          </div>
          <span className="text-sm font-mono font-semibold text-white px-2.5 py-1 rounded border border-white/10 bg-white/5 whitespace-nowrap shrink-0">
            {depth.toFixed(1)} km Deep
          </span>
        </div>

        {/* Full-Width Tall Cross-Section Canvas */}
        <div className="relative w-full flex-1 min-h-[300px] flex flex-col rounded-xl border border-white/10 bg-[#05080F] overflow-hidden select-none">
          <svg
            className="w-full h-full block flex-1"
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            preserveAspectRatio="xMidYMid meet"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="soilWideGrad" x1="0" y1={PAD_T} x2="0" y2={depthToY(3)} gradientUnits="userSpaceOnUse">
                <stop stopColor="#4A3423" />
                <stop offset="1" stopColor="#2E1F14" />
              </linearGradient>
              <linearGradient id="graniteWideGrad" x1="0" y1={depthToY(3)} x2="0" y2={boundaryY} gradientUnits="userSpaceOnUse">
                <stop stopColor="#232834" />
                <stop offset="1" stopColor="#141821" />
              </linearGradient>
              <linearGradient id="slabWideGrad" x1="0" y1={boundaryY} x2="0" y2={PAD_T + PLOT_H} gradientUnits="userSpaceOnUse">
                <stop stopColor="#0E1523" />
                <stop offset="1" stopColor="#060A11" />
              </linearGradient>
            </defs>

            {/* Stratigraphic Bands */}
            <rect x={PAD_L} y={PAD_T} width={PLOT_W} height={depthToY(3) - PAD_T} fill="url(#soilWideGrad)" />
            <rect x={PAD_L} y={PAD_T} width={PLOT_W} height="2.5" fill="#2E7D32" />
            <rect x={PAD_L} y={depthToY(3)} width={PLOT_W} height={boundaryY - depthToY(3)} fill="url(#graniteWideGrad)" />
            <rect
              x={PAD_L}
              y={depthToY(13.5)}
              width={PLOT_W}
              height={depthToY(16.5) - depthToY(13.5)}
              fill="rgba(255,42,54,0.18)"
            />
            <rect x={PAD_L} y={boundaryY} width={PLOT_W} height={PAD_T + PLOT_H - boundaryY} fill="url(#slabWideGrad)" />

            {/* Subtle horizontal depth guide lines */}
            {[0, 15, 35, 65].map((km) => (
              <line
                key={km}
                x1={PAD_L}
                y1={depthToY(km)}
                x2={PAD_L + PLOT_W}
                y2={depthToY(km)}
                stroke={km === 35 ? "rgba(0,240,255,0.45)" : "rgba(255,255,255,0.08)"}
                strokeWidth={km === 35 ? "1.2" : "0.7"}
                strokeDasharray={km === 35 ? "5 4" : "2 4"}
              />
            ))}

            {/* Distance vertical ticks */}
            {[0, 50, 100, 150, 200, 250].map((dkm) => (
              <line
                key={dkm}
                x1={distToX(dkm)}
                y1={PAD_T}
                x2={distToX(dkm)}
                y2={PAD_T + PLOT_H}
                stroke="rgba(255,255,255,0.05)"
                strokeWidth="0.7"
              />
            ))}

            {/* Primary Kopili Fault Plane Trace */}
            <line
              x1={distToX(22)}
              y1={PAD_T}
              x2={distToX(8)}
              y2={PAD_T + PLOT_H}
              stroke={isQuakeZone ? "#FF2A36" : "#00F0FF"}
              strokeWidth={isQuakeZone ? "2.4" : "1.5"}
              strokeDasharray="6 4"
            />

            {/* Boundary Label well clear of dots and edges */}
            <text
              x={PAD_L + PLOT_W - 8}
              y={boundaryY - 7}
              textAnchor="end"
              fill="rgba(0,240,255,0.85)"
              fontSize="9.5"
              fontFamily="monospace"
              letterSpacing="0.8"
            >
              SHALLOW CRUST · DEEP SLAB (35 km)
            </text>

            {/* Right Depth Axis Labels */}
            <text x={PAD_L + PLOT_W + 7} y={depthToY(0) + 3} fill="#9CA3AF" fontSize="9.5" fontFamily="monospace">0 km</text>
            <text x={PAD_L + PLOT_W + 7} y={depthToY(15) + 3} fill="#FF2A36" fontSize="9.5" fontFamily="monospace" fontWeight="bold">15 km</text>
            <text x={PAD_L + PLOT_W + 7} y={depthToY(35) + 3} fill="#00F0FF" fontSize="9.5" fontFamily="monospace">35 km</text>
            <text x={PAD_L + PLOT_W + 7} y={depthToY(65) + 3} fill="#9CA3AF" fontSize="9.5" fontFamily="monospace">65 km</text>

            {/* Distance Axis Labels */}
            <text x={PAD_L} y={SVG_H - 7} fill="#71717A" fontSize="9.5" fontFamily="monospace">0 km · Kopili Core</text>
            <text x={distToX(125)} y={SVG_H - 7} textAnchor="middle" fill="#52525B" fontSize="9.5" fontFamily="monospace">125 km</text>
            <text x={PAD_L + PLOT_W} y={SVG_H - 7} textAnchor="end" fill="#71717A" fontSize="9.5" fontFamily="monospace">250 km</text>

            {/* Interactive Depth Cursor */}
            <line
              x1={PAD_L}
              y1={depthToY(depth)}
              x2={PAD_L + PLOT_W}
              y2={depthToY(depth)}
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeDasharray="4 3"
              strokeOpacity="0.85"
            />
            <circle cx={PAD_L} cy={depthToY(depth)} r="3.5" fill="#FFFFFF" />

            {/* Live 14-day tremor dots */}
            {recentEvents.map((ev, idx) => {
              const cx = distToX(ev.distKm);
              const cy = depthToY(ev.depthKm);
              const color = getDepthDotColor(ev.mag);
              const r = Math.min(7, Math.max(3.5, 1.5 + ev.mag * 1.1));
              return (
                <circle
                  key={`${ev.timeUtc}-${idx}`}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={color}
                  fillOpacity={0.92}
                  stroke="#05080F"
                  strokeWidth="1.4"
                  className="cursor-pointer transition-opacity hover:opacity-100"
                  onMouseEnter={() => setHoveredEv(ev)}
                  onMouseLeave={() => setHoveredEv(null)}
                  onClick={() => setHoveredEv(ev)}
                />
              );
            })}
          </svg>

          {/* Hover Popover inside canvas top-right */}
          {hoveredEv && (
            <div className="pointer-events-none absolute top-2.5 right-14 max-w-[230px] rounded-lg border border-white/15 bg-black/90 px-3 py-2 backdrop-blur-md text-[11px] font-mono shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold" style={{ color: getDepthDotColor(hoveredEv.mag) }}>
                  M{hoveredEv.mag.toFixed(1)} · {hoveredEv.source}
                </span>
                <span className="text-[9.5px] text-zinc-400">
                  {hoveredEv.depthKm <= 35 ? "SHALLOW" : "DEEP"}
                </span>
              </div>
              <div className="font-sans text-white text-xs truncate mt-0.5">{hoveredEv.place}</div>
              <div className="text-zinc-400 text-[10px]">
                {hoveredEv.depthKm.toFixed(1)} km deep · {hoveredEv.distKm.toFixed(0)} km away
              </div>
            </div>
          )}
        </div>

        {/* Compact Horizontal Active Rock Layer Strip */}
        <div className="grid grid-cols-12 gap-4 items-center rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3">
          <div className="col-span-12 sm:col-span-7 min-w-0">
            <div className="text-[9.5px] font-mono text-zinc-500 uppercase tracking-wider">
              ACTIVE ROCK LAYER
            </div>
            <div className={`text-sm font-semibold tracking-tight ${currentLayer.color}`}>
              {currentLayer.title}
            </div>
            <div className="text-[11px] text-zinc-400 leading-snug mt-0.5">
              {currentLayer.desc}
            </div>
          </div>

          <div className="col-span-12 sm:col-span-5 flex items-center sm:justify-end gap-5 font-mono">
            <div>
              <span className="text-[9.5px] text-zinc-500 block">TEMPERATURE</span>
              <span className="text-white font-semibold text-sm">~{tempC}°C</span>
            </div>
            <div>
              <span className="text-[9.5px] text-zinc-500 block">PRESSURE</span>
              <span className="text-white font-semibold text-sm">~{pressureMpa} MPa</span>
            </div>
          </div>
        </div>

        {/* Bottom Probe Depth Slider + Presets */}
        <div className="mt-auto pt-3 space-y-2.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-zinc-500">
                PROBE DEPTH SLIDER
                {recentEvents.length > 0 && (
                  <span className="text-zinc-600"> · {recentEvents.length} live 14d tremors</span>
                )}
              </span>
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
                className={`py-1.5 px-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border cursor-pointer ${
                  Math.abs(depth - item.val) < 1.2
                    ? "bg-zinc-800 text-white border-white/20 font-semibold shadow-sm"
                    : "bg-black/30 text-zinc-400 border-white/5 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
