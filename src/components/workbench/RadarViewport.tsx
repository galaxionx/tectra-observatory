"use client";

import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { OefSpatialHotspot, SeismicEvent } from "@/lib/telemetry-types";

interface RadarViewportProps {
  slipMm: number;
  realHeatmapSrc?: string | null;
  isLiveBaseline?: boolean;
  riskPct?: number;
  recentEvents?: SeismicEvent[];
  showLiveEvents?: boolean;
  spatialHotspots?: OefSpatialHotspot[];
}

interface CityPin {
  name: string;
  role: string;
  x: number;
  y: number;
  status: string;
  details: string;
}

const BBOX = { minLon: 91.2, maxLon: 93.4, minLat: 25.1, maxLat: 26.7 };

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

function getQuakeColor(mag: number): string {
  if (mag >= 5.0) return "#FF2A36";
  if (mag >= 3.5) return "#F59E0B";
  return "#00F0FF";
}

function getHotspotColor(relativeGain: number): string {
  if (relativeGain >= 10) return "#FF2A36";
  if (relativeGain >= 4) return "#F59E0B";
  return "#00F0FF";
}

function formatUtcShort(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  return `${new Date(ms).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

export default function RadarViewport({
  slipMm,
  realHeatmapSrc,
  isLiveBaseline = false,
  riskPct = 0,
  recentEvents = [],
  showLiveEvents = true,
  spatialHotspots = [],
}: RadarViewportProps) {
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [activeCity, setActiveCity] = useState<CityPin | null>(null);
  const [activeQuake, setActiveQuake] = useState<SeismicEvent | null>(null);
  const [activeHotspot, setActiveHotspot] = useState<OefSpatialHotspot | null>(null);
  const [quakesVisible, setQuakesVisible] = useState<boolean>(true);
  const [hotspotsVisible, setHotspotsVisible] = useState<boolean>(false);
  const [opticalError, setOpticalError] = useState<boolean>(false);
  const [failedHeatmapSrc, setFailedHeatmapSrc] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const heatmapCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const id = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(id);
  }, [recentEvents]);

  const useRealHeatmap = Boolean(
    isLiveBaseline &&
      realHeatmapSrc &&
      realHeatmapSrc.trim().length > 0 &&
      failedHeatmapSrc !== realHeatmapSrc
  );

  const heatmapOpacity = riskPct >= 80 ? 0.8 : riskPct >= 50 ? 0.65 : 0.58;

  const plottedQuakes = useMemo(() => {
    if (!showLiveEvents || !isLiveBaseline) return [];
    return recentEvents
      .filter(
        (ev): ev is SeismicEvent & { lat: number; lon: number } =>
          typeof ev.lat === "number" &&
          typeof ev.lon === "number" &&
          ev.lon >= BBOX.minLon &&
          ev.lon <= BBOX.maxLon &&
          ev.lat >= BBOX.minLat &&
          ev.lat <= BBOX.maxLat
      )
      .map((ev) => {
        const x = ((ev.lon - BBOX.minLon) / (BBOX.maxLon - BBOX.minLon)) * 100;
        const y = ((BBOX.maxLat - ev.lat) / (BBOX.maxLat - BBOX.minLat)) * 100;
        const rPx = Math.min(7, Math.max(3, 1.5 + ev.mag * 1.0));
        const ageMs = nowMs > 0 ? nowMs - Date.parse(ev.timeUtc) : Infinity;
        const isRecent48h = Number.isFinite(ageMs) && ageMs >= 0 && ageMs <= 48 * 3_600_000;
        return { ev, x, y, rPx, color: getQuakeColor(ev.mag), isRecent48h };
      });
  }, [recentEvents, showLiveEvents, isLiveBaseline, nowMs]);

  const plottedHotspots = useMemo(() => {
    if (!isLiveBaseline || !spatialHotspots || spatialHotspots.length === 0) return [];
    return spatialHotspots
      .filter(
        (h) =>
          h.lon >= BBOX.minLon - 0.15 &&
          h.lon <= BBOX.maxLon + 0.15 &&
          h.lat >= BBOX.minLat - 0.15 &&
          h.lat <= BBOX.maxLat + 0.15
      )
      .map((h) => {
        const x = ((h.lon - BBOX.minLon) / (BBOX.maxLon - BBOX.minLon)) * 100;
        const y = ((BBOX.maxLat - h.lat) / (BBOX.maxLat - BBOX.minLat)) * 100;
        const norm = Math.min(1, Math.max(0, (Math.log1p(h.relativeGain) - Math.log1p(1.35)) / (Math.log1p(18) - Math.log1p(1.35))));
        const opacity = Number((0.16 + norm * 0.26).toFixed(3));
        const radius = Number((2.8 + norm * 3.4).toFixed(2));
        return { h, x, y, color: getHotspotColor(h.relativeGain), opacity, radius };
      });
  }, [isLiveBaseline, spatialHotspots]);

  const satelliteImageUrl =
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=91.2,25.1,93.4,26.7&bboxSR=4326&imageSR=4326&size=1200,850&format=jpg&f=image";

  useEffect(() => {
    if (useRealHeatmap) return;

    const canvas = heatmapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (slipMm <= 0.05) return;

    const imgData = ctx.createImageData(w, h);
    const data = imgData.data;

    const cx = w * 0.625;
    const cy = h * 0.5;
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

        const lockingDepth = 32.0;
        const shearFactor = Math.atan(acrossFault / lockingDepth) / (Math.PI / 2);
        const alongEnvelope = Math.exp(-Math.pow(alongFault / (w * 0.42), 2));
        const localSlip = slipMm * shearFactor * alongEnvelope;
        const absSlip = Math.abs(localSlip);

        if (absSlip < 0.35) {
          data[idx + 3] = 0;
          continue;
        }

        let r = 0;
        let g = 0;
        let b = 0;
        let alpha = 0;

        if (absSlip < 10.0) {
          const t = (absSlip - 0.35) / 9.65;
          r = Math.floor(t * 95);
          g = Math.floor(205 + t * 35);
          b = Math.floor(255 - t * 65);
          alpha = 0.06 + t * 0.39;
        } else if (absSlip < 12.0) {
          const t = (absSlip - 10.0) / 2.0;
          r = Math.floor(95 + t * 155);
          g = Math.floor(240 - t * 72);
          b = Math.floor(190 - t * 170);
          alpha = 0.45 + t * 0.13;
        } else {
          const t = Math.min(1.0, (absSlip - 12.0) / 18.0);
          r = 255;
          g = Math.floor(168 - t * 126);
          b = Math.floor(20 + t * 34);
          alpha = 0.58 + t * 0.27;
        }

        const fringeIntensity = absSlip >= 12.0 ? 0.38 : 0.28;
        const fringeWave = 0.5 + 0.5 * Math.sin(absSlip * 1.25);
        const modulatedAlpha = alpha * (1 - fringeIntensity + fringeIntensity * fringeWave);

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = Math.min(255, Math.max(0, Math.round(modulatedAlpha * 255)));
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }, [slipMm, useRealHeatmap]);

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
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md h-full flex flex-col">
      <CardContent className="p-5 flex flex-col flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08] mb-4 text-xs">
          <div className="flex items-center gap-2 text-zinc-300">
            <span className="font-mono text-[11px] text-zinc-500">TARGET REGION ·</span>
            <span className="font-medium text-white">Brahmaputra Basin &amp; Kopili Fault</span>
          </div>
          <div className="flex items-center gap-2.5">
            {showLiveEvents && isLiveBaseline && (
              <button
                type="button"
                onClick={() => setQuakesVisible((v) => !v)}
                className={`px-2 py-0.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  quakesVisible
                    ? "bg-[#00F0FF]/10 border-[#00F0FF]/35 text-[#00F0FF]"
                    : "bg-zinc-900 border-white/10 text-zinc-500 hover:text-zinc-300"
                }`}
              >
                QUAKES ({plottedQuakes.length})
              </button>
            )}
            {isLiveBaseline && plottedHotspots.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setHotspotsVisible((v) => {
                    if (v) setActiveHotspot(null);
                    return !v;
                  });
                }}
                className={`px-2 py-0.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  hotspotsVisible
                    ? "bg-[#F59E0B]/10 border-[#F59E0B]/35 text-[#F59E0B]"
                    : "bg-zinc-900 border-white/10 text-zinc-500 hover:text-zinc-300"
                }`}
              >
                ACTIVITY ZONES
              </button>
            )}
            <div className="text-[11px] font-mono text-zinc-500 hidden sm:block">
              Drag divider to inspect subsurface radar
            </div>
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
            {opticalError ? (
              <div className="w-full h-full bg-[radial-gradient(circle_at_60%_50%,#0c2033_0%,#050911_70%)] flex items-end justify-start p-3">
                <span className="text-[10px] font-mono text-zinc-400 bg-black/70 px-2 py-1 rounded border border-white/10">
                  Optical basemap unavailable
                </span>
              </div>
            ) : (
              <img
                src={satelliteImageUrl}
                alt="Northeast India Optical Satellite"
                className="w-full h-full object-cover"
                loading="eager"
                onError={() => setOpticalError(true)}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/20 pointer-events-none" />

            <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/75 backdrop-blur-md border border-white/10 text-[10px] font-mono text-zinc-200">
              Visible Optical Spectrum (Natural Canopy)
            </div>
          </div>

          {/* OVERLAY LAYER: Crisp Grayscale Radar Backdrop + InSAR Heatmap */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
          >
            {opticalError ? (
              <div className="w-full h-full bg-[#020814]" />
            ) : (
              <>
                <img
                  src={satelliteImageUrl}
                  alt="NISAR Radar Backscatter Amplitude"
                  className="w-full h-full object-cover"
                  style={{ filter: "grayscale(100%) contrast(1.45) brightness(0.75)" }}
                  onError={() => setOpticalError(true)}
                />
                <div className="absolute inset-0 bg-[#020b18]/30 pointer-events-none mix-blend-multiply" />
              </>
            )}

            {useRealHeatmap && realHeatmapSrc ? (
              <img
                src={realHeatmapSrc}
                alt="NISAR InSAR Displacement Heatmap"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen"
                style={{ opacity: heatmapOpacity }}
                onError={() => setFailedHeatmapSrc(realHeatmapSrc ?? null)}
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth === 0) {
                    setFailedHeatmapSrc(realHeatmapSrc ?? null);
                  }
                }}
              />
            ) : (
              <canvas
                ref={heatmapCanvasRef}
                width={480}
                height={360}
                className="pointer-events-none absolute inset-0 h-full w-full mix-blend-screen"
              />
            )}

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

          {/* 7-Day ETAS-i v1.2 Spatial Hotspot Overlay */}
          {hotspotsVisible && plottedHotspots.length > 0 && (
            <>
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none z-10"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <defs>
                  {plottedHotspots.map((hs, idx) => (
                    <radialGradient key={`hs-grad-${idx}`} id={`etas-hs-${idx}`}>
                      <stop offset="0%" stopColor={hs.color} stopOpacity={hs.opacity} />
                      <stop offset="55%" stopColor={hs.color} stopOpacity={hs.opacity * 0.42} />
                      <stop offset="100%" stopColor={hs.color} stopOpacity={0} />
                    </radialGradient>
                  ))}
                </defs>
                {plottedHotspots.map((hs, idx) => (
                  <ellipse
                    key={`hs-el-${hs.h.lat}-${hs.h.lon}-${idx}`}
                    cx={hs.x}
                    cy={hs.y}
                    rx={hs.radius}
                    ry={hs.radius * 1.25}
                    fill={`url(#etas-hs-${idx})`}
                  />
                ))}
              </svg>
              {plottedHotspots.map((hs, idx) => (
                <button
                  key={`hs-hit-${hs.h.lat}-${hs.h.lon}-${idx}`}
                  type="button"
                  aria-label={`7D hotspot ${hs.h.lat.toFixed(1)}N ${hs.h.lon.toFixed(1)}E`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveCity(null);
                    setActiveQuake(null);
                    setActiveHotspot(hs.h);
                  }}
                  onMouseEnter={() => setActiveHotspot(hs.h)}
                  onMouseDown={(e) => e.stopPropagation()}
                  style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full z-20 cursor-pointer border border-transparent hover:border-white/40 transition-colors"
                />
              ))}
            </>
          )}

          {/* Live Earthquake Epicenters */}
          {quakesVisible &&
            plottedQuakes.map((q, idx) => (
              <button
                key={`${q.ev.timeUtc}-${q.ev.lat}-${q.ev.lon}-${idx}`}
                type="button"
                aria-label={`M${q.ev.mag.toFixed(1)} ${q.ev.place}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveCity(null);
                  setActiveHotspot(null);
                  setActiveQuake(q.ev);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                style={{ left: `${q.x}%`, top: `${q.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-30 cursor-pointer group flex items-center justify-center"
              >
                {q.isRecent48h && (
                  <span
                    className="absolute rounded-full animate-ping opacity-40"
                    style={{
                      width: `${q.rPx * 3.2}px`,
                      height: `${q.rPx * 3.2}px`,
                      border: `1px solid ${q.color}`,
                      animationDuration: "3.2s",
                    }}
                  />
                )}
                <span
                  className="block rounded-full border border-black/80 transition-transform group-hover:scale-125"
                  style={{
                    width: `${q.rPx * 2}px`,
                    height: `${q.rPx * 2}px`,
                    backgroundColor: q.color,
                  }}
                />
              </button>
            ))}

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
                setActiveQuake(null);
                setActiveHotspot(null);
                setActiveCity(city);
              }}
              onMouseDown={(e) => e.stopPropagation()}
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
          <div className="absolute bottom-3 left-3 flex flex-col items-start gap-1.5 pointer-events-none z-20">
            {hotspotsVisible && plottedHotspots.length > 0 && (
              <div
                title="ETAS-i v1.4.1 0.1° clustering map (verified Spatial S-IGPE +0.63)"
                className="pointer-events-auto px-2 py-0.5 rounded bg-black/75 border border-[#F59E0B]/30 text-[9.5px] font-mono text-zinc-200 tracking-tight"
              >
                7-DAY ACTIVE ZONES · LIVE
              </div>
            )}
            <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-300 bg-black/60 px-2 py-1 rounded border border-white/10">
              <span>↑ N</span>
              <span className="text-white/20">|</span>
              <span>Scale: 50 km</span>
              <span className="text-white/20">|</span>
              <span>25.75°N, 92.25°E</span>
            </div>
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

        {/* Selected City Popover */}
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

        {/* Selected Live Earthquake Popover */}
        {activeQuake && (
          <div className="mt-3.5 p-3.5 bg-zinc-900/80 rounded-xl border border-white/[0.08] flex items-start justify-between text-xs">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 font-mono">
                <span className="font-semibold" style={{ color: getQuakeColor(activeQuake.mag) }}>
                  M{activeQuake.mag.toFixed(1)}
                </span>
                <span className="font-sans font-medium text-white">{activeQuake.place}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded border border-white/10 text-zinc-300">
                  {activeQuake.depthKm <= 35 ? "SHALLOW" : "DEEP SLAB"}
                </span>
              </div>
              <p className="text-zinc-400 font-mono text-[11px]">
                {activeQuake.depthKm.toFixed(1)} km deep · {activeQuake.distKm.toFixed(0)} km from Kopili · {activeQuake.source} · {formatUtcShort(activeQuake.timeUtc)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveQuake(null)}
              className="text-zinc-500 hover:text-white font-mono text-xs px-2 py-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Selected Spatial Hotspot Popover */}
        {activeHotspot && (
          <div className="mt-3.5 p-3.5 bg-zinc-900/80 rounded-xl border border-white/[0.08] flex items-start justify-between text-xs">
            <div className="space-y-0.5">
              <div className="font-mono text-[10px] font-semibold tracking-wider uppercase" style={{ color: getHotspotColor(activeHotspot.relativeGain) }}>
                ACTIVE TREMOR ZONE
              </div>
              <div className="text-[11px] text-zinc-200">
                <span className="font-medium text-white">
                  {activeHotspot.relativeGain.toFixed(1)}× busier than average
                </span>
                {" · "}
                ~{((1 - Math.exp(-activeHotspot.rate7d)) * 100).toFixed(1)}% chance within 11 km this week
                {" · "}
                <span className="font-mono text-zinc-400">
                  {activeHotspot.lat.toFixed(1)}°N, {activeHotspot.lon.toFixed(1)}°E
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveHotspot(null)}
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
