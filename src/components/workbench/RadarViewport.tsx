"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";

interface RadarViewportProps {
  slipMm: number;
  realHeatmapSrc?: string | null;
  realAmplitudeSrc?: string | null;
}

interface CityPin {
  name: string;
  role: string;
  x: number;
  y: number;
  status: string;
  details: string;
}

const CITIES: CityPin[] = [
  {
    name: "Guwahati",
    role: "Brahmaputra Valley Hub",
    x: 38,
    y: 34,
    status: "Stable (0.1 mm/yr)",
    details: "Alluvial river terrace. Background plate motion within baseline limits.",
  },
  {
    name: "Shillong",
    role: "Meghalaya Plateau",
    x: 26,
    y: 68,
    status: "Rigid Block Anchor",
    details: "Crystalline bedrock horst. Zero localized strain anomaly detected.",
  },
  {
    name: "Hojai / Kopili",
    role: "Fault Strike Axis",
    x: 64,
    y: 52,
    status: "Primary Sensor Target",
    details: "Active strike-slip corridor bisecting Assam. Primary focus of TECTRA InSAR tracking.",
  },
];

export default function RadarViewport({
  slipMm,
  realHeatmapSrc,
  realAmplitudeSrc,
}: RadarViewportProps) {
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [activeCity, setActiveCity] = useState<CityPin | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const heatmapCanvasRef = useRef<HTMLCanvasElement>(null);

  const satelliteImageUrl =
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=91.2,25.1,93.4,26.7&bboxSR=4326&imageSR=4326&size=1200,850&format=jpg&f=image";

  // Procedural fallback heatmap when testing simulated slip
  useEffect(() => {
    // Only run procedural calculation if there is simulated slip or no real asset
    if (realHeatmapSrc && slipMm === 0) return;

    const canvas = heatmapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.createImageData(w, h);
    const data = imgData.data;

    // Calibrated NW-SE fault center & strike angle (~58.4° from horizontal)
    const cx = w * 0.625;
    const cy = h * 0.50;
    const rad = (58.4 * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;

        const dx = x - cx;
        const dy = y - cy;
        const alongFault = dx * cosA + dy * sinA;
        const acrossFault = -dx * sinA + dy * cosA;

        const lockingDepth = 26.0;
        const shearFactor = Math.atan(acrossFault / lockingDepth) / (Math.PI / 2);
        const alongEnvelope = Math.exp(-Math.pow(alongFault / (w * 0.42), 2));
        
        const localSlip = slipMm * shearFactor * alongEnvelope;
        const absSlip = Math.abs(localSlip);

        let r = 0, g = 0, b = 0, a = 0;

        if (absSlip < 1.0) {
          r = 0;
          g = Math.floor(180 + absSlip * 60);
          b = Math.floor(220 + absSlip * 35);
          a = Math.floor(20 + absSlip * 40);
        } else if (absSlip < 12.0) {
          const t = (absSlip - 1.0) / 11.0;
          r = Math.floor(t * 245);
          g = Math.floor(190 + t * 40);
          b = Math.floor((1 - t) * 180);
          a = Math.floor(65 + t * 90);
        } else {
          const t = Math.min(1.0, (absSlip - 12.0) / 22.0);
          r = 255;
          g = Math.floor((1 - t) * 158);
          b = Math.floor((1 - t) * 20);
          a = Math.floor(155 + t * 75);
        }

        if (slipMm > 3) {
          const fringeWave = 0.5 + 0.5 * Math.sin(absSlip * 0.65);
          a = Math.floor(a * (0.85 + 0.15 * fringeWave));
        }

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = a;
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }, [slipMm, realHeatmapSrc]);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const clamped = Math.min(96, Math.max(4, (x / rect.width) * 100));
    setSliderPos(clamped);
  }, []);

  const handleTouch = useCallback(
    (e: TouchEvent) => {
      if (!isDragging) return;
      handleMove(e.touches[0].clientX);
    },
    [isDragging, handleMove]
  );

  const handleMouse = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      handleMove(e.clientX);
    },
    [isDragging, handleMove]
  );

  const stopDrag = useCallback(() => setIsDragging(false), []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouse);
      window.addEventListener("mouseup", stopDrag);
      window.addEventListener("touchmove", handleTouch);
      window.addEventListener("touchend", stopDrag);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouse);
      window.removeEventListener("mouseup", stopDrag);
      window.removeEventListener("touchmove", handleTouch);
      window.removeEventListener("touchend", stopDrag);
    };
  }, [isDragging, handleMouse, stopDrag, handleTouch]);

  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md">
      <CardContent className="p-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08] mb-4 text-xs">
          <div className="flex items-center gap-2 text-zinc-300">
            <span className="font-mono text-[11px] text-zinc-500">TARGET REGION ·</span>
            <span className="font-medium text-white">Brahmaputra Basin & Kopili Fault</span>
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            Drag divider to inspect subsurface radar
          </div>
        </div>

        {/* Dual-Spectrum Satellite Viewport */}
        <div
          ref={containerRef}
          onMouseDown={() => setIsDragging(true)}
          onTouchStart={() => setIsDragging(true)}
          className="relative w-full aspect-[4/3] rounded-xl bg-zinc-950 overflow-hidden select-none cursor-ew-resize border border-white/10"
        >
          {/* BASE LAYER: Optical Satellite Photography */}
          <div className="absolute inset-0">
            <img
              src={satelliteImageUrl}
              alt="Northeast India Optical Satellite"
              className="w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/20 pointer-events-none" />

            <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/75 backdrop-blur-md border border-white/10 text-[10px] font-mono text-zinc-200">
              Visible Optical Spectrum (Natural Canopy)
            </div>
          </div>

          {/* OVERLAY LAYER: NISAR Radar Backscatter + InSAR Displacement */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
          >
            {/* 1. Radar Amplitude Imagery: Uses real Kaggle asset if available, else filtered optical */}
            {realAmplitudeSrc && slipMm === 0 ? (
              <img
                src={realAmplitudeSrc}
                alt="Direct NISAR SAR Amplitude"
                className="w-full h-full object-cover"
              />
            ) : (
              <>
                <img
                  src={satelliteImageUrl}
                  alt="NISAR Radar Backscatter Amplitude"
                  className="w-full h-full object-cover filter grayscale contrast-[1.65] brightness-[0.52]"
                />
                <div className="absolute inset-0 bg-[#020b18]/40 pointer-events-none mix-blend-multiply" />
              </>
            )}

            {/* 2. Displacement Heatmap: Uses real Kaggle InSAR PNG if available, else procedural canvas */}
            {realHeatmapSrc && slipMm === 0 ? (
              <img
                src={realHeatmapSrc}
                alt="Kaggle InSAR Displacement Heatmap"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none mix-blend-screen"
              />
            ) : (
              <canvas
                ref={heatmapCanvasRef}
                width={384}
                height={288}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none mix-blend-screen"
              />
            )}

            {/* 3. Kopili Fault Line Strike Axis (Calibrated NW-SE Trace) */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 400 300">
              <line
                x1="170"
                y1="20"
                x2="330"
                y2="280"
                stroke={slipMm > 15 ? "#FF2A36" : "#00F0FF"}
                strokeWidth={slipMm > 15 ? "2.5" : "1.8"}
                strokeDasharray="6 4"
                strokeOpacity={0.9}
              />
            </svg>

            <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-black/80 backdrop-blur-md border border-[#00F0FF]/30 text-[10px] font-mono text-[#00F0FF]">
              NISAR L-Band Displacement (λ = 24.0 cm)
            </div>
          </div>

          {/* Split Divider */}
          <div
            className="absolute top-0 bottom-0 w-[1px] bg-white z-20 pointer-events-none shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            style={{ left: `${sliderPos}%` }}
          >
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-zinc-950 border border-white/80 shadow-lg flex items-center justify-center cursor-ew-resize pointer-events-auto">
              <span className="text-[10px] text-white font-mono leading-none">⟷</span>
            </div>
          </div>

          {/* Cities */}
          {CITIES.map((city) => (
            <div
              key={city.name}
              onClick={(e) => {
                e.stopPropagation();
                setActiveCity(city);
              }}
              style={{ left: `${city.x}%`, top: `${city.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 cursor-pointer group"
            >
              <div className="w-2 h-2 rounded-full bg-white ring-2 ring-black/80 group-hover:scale-125 transition-transform" />
              <div className="mt-1 px-1.5 py-0.5 rounded bg-black/80 border border-white/10 font-sans text-[10px] font-medium text-zinc-200 whitespace-nowrap backdrop-blur-sm">
                {city.name}
              </div>
            </div>
          ))}

          {/* Cartographic Edge Elements */}
          <div className="absolute bottom-3 left-3 flex items-center gap-3 text-[10px] font-mono text-zinc-300 pointer-events-none bg-black/60 px-2 py-1 rounded border border-white/10">
            <span>↑ N</span>
            <span className="text-white/20">|</span>
            <span>Scale: 50 km</span>
            <span className="text-white/20">|</span>
            <span>25.75°N, 92.25°E</span>
          </div>
        </div>

        {/* Calibrated InSAR Displacement Scale Legend */}
        <div className="mt-3.5 pt-3 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-zinc-400">LOS DEFORMATION SCALE:</span>
            <div className="flex items-center gap-1.5">
              <div className="w-28 h-2 rounded-full bg-gradient-to-r from-[#00F0FF] via-[#F59E0B] to-[#FF2A36]" />
              <div className="flex items-center justify-between w-28 text-[9px] font-mono text-zinc-400">
                <span>0 mm</span>
                <span>+15 mm</span>
                <span>+30 mm</span>
              </div>
            </div>
          </div>
          <span className="text-[11px] font-mono text-zinc-500">
            Target: Kopili Strike-Slip Zone
          </span>
        </div>

        {/* Selected City Popover Card */}
        {activeCity && (
          <div className="mt-3.5 p-3.5 bg-zinc-900/80 rounded-xl border border-white/[0.08] flex items-start justify-between text-xs">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-medium text-white">{activeCity.name}</span>
                <span className="text-[10px] font-mono text-zinc-400">({activeCity.role})</span>
                <span className="text-[10px] font-mono text-[#00F0FF]">{activeCity.status}</span>
              </div>
              <p className="text-zinc-400 font-light leading-relaxed text-[11px]">
                {activeCity.details}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveCity(null)}
              className="text-zinc-500 hover:text-white font-mono text-xs px-2 py-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}