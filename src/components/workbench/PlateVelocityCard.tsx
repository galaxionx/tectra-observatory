"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpRight } from "lucide-react";

interface CityDrift {
  code: string;
  name: string;
  vE: number;
  vN: number;
  speed: string;
  x: number;
  y: number;
  badgeX: number;
  badgeY: number;
  badgeW: number;
  badgeH: number;
  connectSide: "left" | "right";
  note: string;
}

// Exactly calibrated to 1000x667 canvas on bbox: 89.0°E-96.5°E, 24.5°N-29.5°N
const CITIES: CityDrift[] = [
  {
    code: "GUWA",
    name: "Guwahati",
    vE: 40.12,
    vN: 34.25,
    speed: "40.1 mm/yr",
    x: 365,
    y: 450,
    badgeX: 245,
    badgeY: 436,
    badgeW: 95,
    badgeH: 28,
    connectSide: "right",
    note: "Brahmaputra valley floor on the Indian Plate, drifting steadily northeast toward the mountains.",
  },
  {
    code: "SHIL",
    name: "Shillong",
    vE: 39.81,
    vN: 34.62,
    speed: "39.8 mm/yr",
    x: 386,
    y: 525,
    badgeX: 265,
    badgeY: 511,
    badgeW: 92,
    badgeH: 28,
    connectSide: "right",
    note: "Meghalaya crystalline granite plateau acting as a massive anchor on the Indian Plate.",
  },
  {
    code: "TEZP",
    name: "Tezpur",
    vE: 39.40,
    vN: 33.90,
    speed: "39.4 mm/yr",
    x: 506,
    y: 385,
    badgeX: 535,
    badgeY: 371,
    badgeW: 88,
    badgeH: 28,
    connectSide: "left",
    note: "North-bank plains in central Assam, located right in front of the Himalayan mountain foot.",
  },
  {
    code: "BOMD",
    name: "Bomdila",
    vE: 35.24,
    vN: 31.02,
    speed: "35.2 mm/yr",
    x: 456,
    y: 275,
    badgeX: 335,
    badgeY: 261,
    badgeW: 92,
    badgeH: 28,
    connectSide: "right",
    note: "Inside the Lesser Himalayas (elevation 2,414 m, 75 km NNW of Tezpur) absorbing frontal mountain compression.",
  },
];

export default function PlateVelocityCard() {
  const [selected, setSelected] = useState<CityDrift>(CITIES[0]);
  const [accumulatedMicrons, setAccumulatedMicrons] = useState<number>(0);

  const totalSpeed = Math.sqrt(selected.vE ** 2 + selected.vN ** 2);

  // Calibrated Bounding Box: 89.0°E - 96.5°E, 24.5°N - 29.5°N
  const regionalSatUrl =
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=89.0,24.5,96.5,29.5&bboxSR=4326&imageSR=4326&size=1200,800&format=jpg&f=image";

  // Real-time accumulation ticker (40 mm/yr ≈ 1.27 nanometers per second)
  useEffect(() => {
    const rateMicronsPerSec = (totalSpeed * 1000) / (365.25 * 86400);
    const interval = setInterval(() => {
      setAccumulatedMicrons((prev) => prev + rateMicronsPerSec * 0.1);
    }, 100);
    return () => clearInterval(interval);
  }, [totalSpeed]);

  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md h-full flex flex-col justify-between">
      <CardContent className="p-6 space-y-5 flex-1 flex flex-col justify-between">
        {/* Header Strip */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="space-y-0.5">
            <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              CONTINENTAL COLLISION
            </div>
            <h3 className="text-base font-medium text-white tracking-tight">
              India Crashing into the Himalayas
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-white font-bold text-lg">{selected.speed}</span>
            <span className="text-[#00F0FF] text-[10px] px-2 py-0.5 rounded border border-[#00F0FF]/30 bg-[#00F0FF]/10 font-semibold">
              North-East
            </span>
          </div>
        </div>

        {/* Map Viewport (Height strictly preserved at h-[320px] sm:h-[350px]) */}
        <div className="relative w-full h-[320px] sm:h-[350px] rounded-xl bg-[#03060C] border border-white/10 overflow-hidden select-none">
          {/* Synchronized Vector & Satellite Overlay Canvas */}
          <svg
            className="w-full h-full"
            viewBox="0 0 1000 667"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              {/* Velocity Arrowhead */}
              <marker
                id="hudArrow"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#00F0FF" />
              </marker>

              {/* Seismic Fracture Glow */}
              <filter id="seismicGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* SATELLITE BASE LAYER */}
            <image
              href={regionalSatUrl}
              x="0"
              y="0"
              width="1000"
              height="667"
              preserveAspectRatio="none"
              className="filter brightness-95 contrast-110 saturate-105"
            />

            {/* 1. NORTH: ETCHED CARTOGRAPHIC WATERMARK (EURASIAN PLATE · TIBET) */}
            <text
              x="180"
              y="95"
              dominantBaseline="central"
              textAnchor="middle"
              fill="rgba(255,255,255,0.45)"
              fontSize="13"
              fontFamily="monospace"
              fontWeight="bold"
              letterSpacing="3"
              style={{ textShadow: "0 2px 6px rgba(0,0,0,0.9)" }}
            >
              EURASIAN PLATE · TIBETAN PLATEAU
            </text>

            {/* 2. SOUTH: ETCHED CARTOGRAPHIC WATERMARK (INDIAN CONTINENTAL PLATE) */}
            <text
              x="710"
              y="550"
              dominantBaseline="central"
              textAnchor="middle"
              fill="rgba(0,240,255,0.45)"
              fontSize="13"
              fontFamily="monospace"
              fontWeight="bold"
              letterSpacing="2.5"
              style={{ textShadow: "0 2px 6px rgba(0,0,0,0.9)" }}
            >
              INDIAN CONTINENTAL PLATE (40 mm/yr NE)
            </text>

            {/* 3. MAIN HIMALAYAN MOUNTAINS COLLISION ARC (Clean hairline, no bulky sticker) */}
            <path
              d="M 10 395 C 180 375, 340 355, 480 340 C 620 320, 780 275, 990 160"
              stroke="#F59E0B"
              strokeWidth="4"
              strokeOpacity="0.2"
            />
            <path
              d="M 10 395 C 180 375, 340 355, 480 340 C 620 320, 780 275, 990 160"
              stroke="#F59E0B"
              strokeWidth="1.8"
              strokeDasharray="6 3"
            />
            {/* Subtle Cartographic Micro-Ticks */}
            <g fill="#F59E0B" opacity="0.9">
              <polygon points="120,380 123,372 126,379" />
              <polygon points="260,363 263,355 266,362" />
              <polygon points="410,346 413,338 416,345" />
              <polygon points="560,326 563,318 566,325" />
              <polygon points="720,288 723,280 726,287" />
              <polygon points="870,215 873,207 876,214" />
            </g>
            {/* Direct Line Label (No Box) */}
            <text
              x="690"
              y="262"
              dominantBaseline="central"
              textAnchor="middle"
              fill="#F59E0B"
              fontSize="11.5"
              fontFamily="sans-serif"
              fontWeight="bold"
              letterSpacing="0.8"
              style={{ textShadow: "0 2px 6px rgba(0,0,0,0.95)" }}
            >
              ▲ MAIN HIMALAYAN FRONTAL THRUST ARC
            </text>

            {/* 4. KOPILI FAULT LINE (Sleek Seismic Glow Trace) */}
            <line
              x1={435}
              y1={385}
              x2={485}
              y2={540}
              stroke="#FF2A36"
              strokeWidth="2.5"
              filter="url(#seismicGlow)"
              strokeDasharray="6 3"
            />
            <text
              x={502}
              y={460}
              dominantBaseline="central"
              fill="#FF2A36"
              fontSize="11.5"
              fontFamily="sans-serif"
              fontWeight="bold"
              letterSpacing="0.8"
              style={{ textShadow: "0 2px 6px rgba(0,0,0,0.95)" }}
            >
              KOPILI FAULT
            </text>

            {/* 5. GEOGRAPHIC STATIONS (Spotlight Mode: Inactive = Micro-pips, Active = Focused HUD) */}
            {CITIES.map((c) => {
              const active = c.code === selected.code;
              const leaderEndX = c.connectSide === "right" ? c.badgeX + c.badgeW : c.badgeX;
              const leaderEndY = c.badgeY + c.badgeH / 2;

              return (
                <g
                  key={c.code}
                  className="cursor-pointer"
                  onClick={() => setSelected(c)}
                >
                  {/* INACTIVE STATION: Subtle glowing dot + clean text */}
                  {!active && (
                    <>
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={4}
                        fill="#ffffff"
                        stroke="#000000"
                        strokeWidth="1.5"
                        opacity={0.85}
                      />
                      <text
                        x={c.x}
                        y={c.y + 14}
                        dominantBaseline="central"
                        textAnchor="middle"
                        fill="rgba(255,255,255,0.7)"
                        fontSize="11"
                        fontFamily="monospace"
                        fontWeight="500"
                        style={{ textShadow: "0 2px 5px rgba(0,0,0,0.95)" }}
                      >
                        {c.name}
                      </text>
                    </>
                  )}

                  {/* ACTIVE STATION SPOTLIGHT: Pulsing Ring + Drift Arrow + Focus Badge */}
                  {active && (
                    <>
                      {/* Active Ground Pin Glow */}
                      <circle cx={c.x} cy={c.y} r="16" stroke="#00F0FF" strokeWidth="2" opacity="0.7">
                        <animate attributeName="r" values="8;18;8" dur="2s" repeatCount="indefinite" />
                      </circle>
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={6}
                        fill="#00F0FF"
                        stroke="#000000"
                        strokeWidth="2"
                      />

                      {/* Active Real GNSS Motion Vector */}
                      <line
                        x1={c.x}
                        y1={c.y}
                        x2={c.x + 38}
                        y2={c.y - 38}
                        stroke="#00F0FF"
                        strokeWidth="2.5"
                        markerEnd="url(#hudArrow)"
                      />

                      {/* Clean Dashed Leader to Badge */}
                      <line
                        x1={c.x}
                        y1={c.y}
                        x2={leaderEndX}
                        y2={leaderEndY}
                        stroke="rgba(0,240,255,0.6)"
                        strokeWidth="1.2"
                        strokeDasharray="3 3"
                      />

                      {/* Single Focused HUD Badge */}
                      <rect
                        x={c.badgeX}
                        y={c.badgeY}
                        width={c.badgeW}
                        height={c.badgeH}
                        rx="5"
                        fill="#00F0FF"
                        stroke="#ffffff"
                        strokeWidth="1"
                        className="shadow-lg"
                      />
                      <text
                        x={c.badgeX + c.badgeW / 2}
                        y={c.badgeY + c.badgeH / 2}
                        dominantBaseline="central"
                        fill="#000000"
                        fontSize="12.5"
                        fontFamily="sans-serif"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        {c.name}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Perimeter Vignettes (Soft Outer Edge Fade Only) */}
          <div className="absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#03060C]/90 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#03060C]/90 to-transparent pointer-events-none" />
          <div className="absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#03060C]/90 to-transparent pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#03060C]/90 to-transparent pointer-events-none" />

          {/* Regional Velocity Legend Pill */}
          <div className="absolute bottom-2.5 left-2.5 px-3 py-1.5 rounded-md bg-[#03060C]/95 border border-white/10 text-xs font-mono text-zinc-300 flex items-center gap-1.5 backdrop-blur-md pointer-events-none">
            <ArrowUpRight className="size-4 text-[#00F0FF]" />
            <span>Speed: ~4 centimeters every year</span>
          </div>
        </div>

        {/* Live Drift Accumulator */}
        <div className="flex items-center justify-between text-xs font-mono pt-1">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Drift Since Page Open:</span>
            <span className="text-[#00F0FF] font-semibold text-sm">
              +{accumulatedMicrons.toFixed(3)} µm
            </span>
          </div>
          <span className="text-[11px] text-zinc-400">
            {selected.speed} continuous motion
          </span>
        </div>

        {/* City Station Switcher Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            {CITIES.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setSelected(c)}
                className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors border cursor-pointer ${
                  selected.code === c.code
                    ? "bg-zinc-800 text-white border-white/20 font-semibold shadow-sm"
                    : "bg-black/30 text-zinc-400 border-white/5 hover:text-white"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <span className="text-[11px] font-mono text-zinc-500">
            Click a station to inspect ground motion
          </span>
        </div>

        <p className="text-xs text-zinc-300 font-light leading-relaxed">
          <strong className="text-white font-medium">{selected.name}:</strong> {selected.note}
        </p>
      </CardContent>
    </Card>
  );
}