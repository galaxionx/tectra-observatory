"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, MoveHorizontal, Radio } from "lucide-react";
import {
  degreesLat,
  degreesLong,
  eciToGeodetic,
  gstime,
  propagate,
  twoline2satrec,
  type SatRec,
} from "satellite.js";
import type { OefSpatialHotspot, SeismicEvent } from "@/lib/telemetry-types";

interface MobileRadarTabProps {
  slipMm: number;
  riskPct: number;
  isLiveBaseline: boolean;
  realHeatmapSrc?: string | null;
  recentEvents?: SeismicEvent[];
  spatialHotspots?: OefSpatialHotspot[];
}

interface RadarCityPin {
  name: string;
  role: string;
  x: number;
  y: number;
  status: string;
  details: string;
}

interface GnssStation {
  code: string;
  name: string;
  vE: number;
  vN: number;
  note: string;
}

interface TleSat {
  id: "nisar" | "sentinel-1c" | "sentinel-1d";
  name: string;
  line1: string;
  line2: string;
}

interface TlePayload {
  source: "CELESTRAK_LIVE" | "NOMINAL";
  satellites: TleSat[];
}

const BBOX = { minLon: 91.2, maxLon: 93.4, minLat: 25.1, maxLat: 26.7 };
const KOPILI_LAT = 25.75;
const KOPILI_LON = 92.25;
const EARTH_RADIUS_KM = 6371.0;
const OVERPASS_RANGE_KM = 650.0;

const SATELLITE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=91.2,25.1,93.4,26.7&bboxSR=4326&imageSR=4326&size=1200,850&format=jpg&f=image";

const RADAR_CITIES: RadarCityPin[] = [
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
    details: "Active strike-slip corridor bisecting Assam. Core TECTRA InSAR zone.",
  },
];

const GNSS_STATIONS: GnssStation[] = [
  {
    code: "GUWA",
    name: "Guwahati",
    vE: 40.12,
    vN: 34.25,
    note: "Valley floor on the Indian Plate, drifting northeast toward the Himalayas.",
  },
  {
    code: "SHIL",
    name: "Shillong",
    vE: 39.81,
    vN: 34.62,
    note: "Meghalaya granite plateau acting as a rigid anchor block.",
  },
  {
    code: "TEZP",
    name: "Tezpur",
    vE: 39.4,
    vN: 33.9,
    note: "North-bank plains facing the Himalayan frontal thrust.",
  },
  {
    code: "BOMD",
    name: "Bomdila",
    vE: 35.24,
    vN: 31.02,
    note: "Lesser Himalayas absorbing frontal mountain compression.",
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

function greatCircleKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toR = (d: number) => (d * Math.PI) / 180;
  const dp = toR(lat2 - lat1);
  const dl = toR(lon2 - lon1);
  const a =
    Math.sin(dp / 2) ** 2 +
    Math.cos(toR(lat1)) * Math.cos(toR(lat2)) * Math.sin(dl / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(Math.min(1, a)), Math.sqrt(Math.max(0, 1 - a)));
}

function findNextPassMs(satrec: SatRec, startMs: number): number | null {
  const horizonSec = 12 * 86_400;
  for (let s = 0; s <= horizonSec; s += 180) {
    const tMs = startMs + s * 1000;
    const date = new Date(tMs);
    const pv = propagate(satrec, date);
    if (!pv || !pv.position || typeof pv.position === "boolean") continue;
    const geo = eciToGeodetic(pv.position, gstime(date));
    const lat = degreesLat(geo.latitude);
    const lon = degreesLong(geo.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (greatCircleKm(lat, lon, KOPILI_LAT, KOPILI_LON) <= OVERPASS_RANGE_KM) {
      return tMs;
    }
  }
  return null;
}

function formatCd(remSec: number): string {
  const s = Math.max(0, Math.floor(remSec));
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}h ${pad(m)}m ${pad(sec)}s`;
}

type SelectedMapItem =
  | { kind: "city"; data: RadarCityPin }
  | { kind: "quake"; data: SeismicEvent }
  | { kind: "zone"; data: OefSpatialHotspot }
  | null;

export default function MobileRadarTab({
  slipMm,
  riskPct,
  isLiveBaseline,
  realHeatmapSrc,
  recentEvents = [],
  spatialHotspots = [],
}: MobileRadarTabProps) {
  const [sliderPos, setSliderPos] = useState(50);
  const [quakesVisible, setQuakesVisible] = useState(true);
  const [zonesVisible, setZonesVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<SelectedMapItem>(null);
  const [opticalError, setOpticalError] = useState(false);
  const [failedHeatmapSrc, setFailedHeatmapSrc] = useState<string | null>(null);
  const [stationCode, setStationCode] = useState("GUWA");
  const [accumMicrons, setAccumMicrons] = useState(0);
  const [nisarCountdown, setNisarCountdown] = useState("Syncing...");
  const [s1Countdown, setS1Countdown] = useState("Syncing...");

  const mapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);

  const useRealHeatmap = Boolean(
    isLiveBaseline &&
      realHeatmapSrc &&
      realHeatmapSrc.trim().length > 0 &&
      failedHeatmapSrc !== realHeatmapSrc
  );

  const heatmapOpacity = riskPct >= 80 ? 0.8 : riskPct >= 50 ? 0.65 : 0.58;

  const plottedQuakes = useMemo(() => {
    if (!isLiveBaseline) return [];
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
      .map((ev) => ({
        ev,
        x: ((ev.lon - BBOX.minLon) / (BBOX.maxLon - BBOX.minLon)) * 100,
        y: ((BBOX.maxLat - ev.lat) / (BBOX.maxLat - BBOX.minLat)) * 100,
        color: getQuakeColor(ev.mag),
        r: Math.min(8, Math.max(4, 2 + ev.mag)),
      }));
  }, [recentEvents, isLiveBaseline]);

  const plottedZones = useMemo(() => {
    if (!isLiveBaseline || spatialHotspots.length === 0) return [];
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
        const norm = Math.min(
          1,
          Math.max(0, (Math.log1p(h.relativeGain) - Math.log1p(1.35)) / (Math.log1p(18) - Math.log1p(1.35)))
        );
        return {
          h,
          x,
          y,
          color: getHotspotColor(h.relativeGain),
          opacity: Number((0.18 + norm * 0.28).toFixed(3)),
          radius: Number((3.0 + norm * 3.5).toFixed(2)),
        };
      });
  }, [isLiveBaseline, spatialHotspots]);

  // Calibrated Okada shear canvas for Replay / Stress Test modes
  useEffect(() => {
    if (useRealHeatmap) return;
    const canvas = canvasRef.current;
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
        const shearFactor = Math.atan(acrossFault / 32.0) / (Math.PI / 2);
        const alongEnvelope = Math.exp(-Math.pow(alongFault / (w * 0.42), 2));
        const absSlip = Math.abs(slipMm * shearFactor * alongEnvelope);
        if (absSlip < 0.35) continue;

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
        const wave = 0.5 + 0.5 * Math.sin(absSlip * 1.25);
        const mod = alpha * (0.7 + 0.3 * wave);
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = Math.min(255, Math.max(0, Math.round(mod * 255)));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }, [slipMm, useRealHeatmap]);

  const updateSliderFromClientX = useCallback((clientX: number) => {
    const el = mapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.min(94, Math.max(6, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture was already released
    }
  };

  const selectedStation =
    GNSS_STATIONS.find((s) => s.code === stationCode) ?? GNSS_STATIONS[0];
  const speedMmYr = Math.sqrt(selectedStation.vE ** 2 + selectedStation.vN ** 2);

  // Live micrometer drift ticker (~1.27 nm/sec)
  useEffect(() => {
    const rateMicronsPerSec = (speedMmYr * 1000) / (365.25 * 86400);
    const id = setInterval(() => {
      setAccumMicrons((prev) => prev + rateMicronsPerSec * 0.25);
    }, 250);
    return () => clearInterval(id);
  }, [speedMmYr]);

  // Lazy SGP4 overpass countdowns via existing /api/tle endpoint
  useEffect(() => {
    let cancelled = false;
    let nisarTarget: number | null = null;
    let s1Target: number | null = null;

    const updateTick = () => {
      const now = new Date();
      const nowMs = now.getTime();
      const utcSec =
        now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds();
      setNisarCountdown(
        nisarTarget && nisarTarget > nowMs
          ? formatCd((nisarTarget - nowMs) / 1000)
          : formatCd(12 * 3600 - (utcSec % (12 * 3600)))
      );
      setS1Countdown(
        s1Target && s1Target > nowMs
          ? formatCd((s1Target - nowMs) / 1000)
          : formatCd(9.6 * 3600 - (utcSec % (9.6 * 3600)))
      );
    };

    fetch("/api/tle", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as TlePayload;
        if (cancelled || data.source !== "CELESTRAK_LIVE") return;
        const nowMs = Date.now();
        for (const sat of data.satellites) {
          try {
            const sr = twoline2satrec(sat.line1, sat.line2);
            const next = findNextPassMs(sr, nowMs);
            if (!next) continue;
            if (sat.id === "nisar") {
              nisarTarget = next;
            } else if (!s1Target || next < s1Target) {
              s1Target = next;
            }
          } catch {
            // Skip malformed TLE
          }
        }
      })
      .catch(() => {
        // Fallback to nominal period countdown
      });

    const kickoff = setTimeout(updateTick, 0);
    const interval = setInterval(updateTick, 1000);
    return () => {
      cancelled = true;
      clearTimeout(kickoff);
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-md p-3.5 space-y-3">
        <div className="text-sm font-medium text-white">
          Kopili Fault Radar Split
        </div>

        {/* Touch-Friendly Split Viewport */}
        <div
          ref={mapRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative aspect-[4/3] w-full rounded-xl overflow-hidden select-none touch-none border border-white/10 bg-[#040812]"
        >
          {/* Base Layer: Optical */}
          {opticalError ? (
            <div className="w-full h-full bg-[radial-gradient(circle_at_60%_50%,#0c2033_0%,#050911_70%)]" />
          ) : (
            <img
              src={SATELLITE_URL}
              alt="Northeast India Optical Basemap"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              onError={() => setOpticalError(true)}
            />
          )}

          {/* Overlay Layer: Grayscale Radar + InSAR Heatmap */}
          <div
            className="absolute inset-0 overflow-hidden pointer-events-none"
            style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
          >
            {!opticalError && (
              <img
                src={SATELLITE_URL}
                alt="Radar Backscatter"
                className="w-full h-full object-cover"
                style={{ filter: "grayscale(100%) contrast(1.45) brightness(0.75)" }}
              />
            )}

            {useRealHeatmap && realHeatmapSrc ? (
              <img
                src={realHeatmapSrc}
                alt="NISAR InSAR Displacement Heatmap"
                className="absolute inset-0 w-full h-full object-cover mix-blend-screen"
                style={{ opacity: heatmapOpacity }}
                onError={() => setFailedHeatmapSrc(realHeatmapSrc ?? null)}
              />
            ) : (
              <canvas
                ref={canvasRef}
                width={320}
                height={240}
                className="absolute inset-0 w-full h-full mix-blend-screen"
              />
            )}

            <svg
              className="absolute inset-0 w-full h-full"
              viewBox="0 0 400 300"
              preserveAspectRatio="none"
            >
              <line
                x1="170"
                y1="20"
                x2="330"
                y2="280"
                stroke={slipMm > 15 ? "#FF2A36" : "#00F0FF"}
                strokeWidth="2.2"
                strokeDasharray="6 4"
                strokeOpacity={0.9}
              />
            </svg>
          </div>

          {/* Activity Zone Ellipses (v1.4.1 Spatial Kernel) */}
          {zonesVisible && plottedZones.length > 0 && (
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {plottedZones.map((z, i) => (
                <ellipse
                  key={i}
                  cx={z.x}
                  cy={z.y}
                  rx={z.radius}
                  ry={z.radius * 0.72}
                  fill={z.color}
                  fillOpacity={z.opacity}
                  transform={`rotate(-32 ${z.x} ${z.y})`}
                />
              ))}
            </svg>
          )}

          {/* Tappable Activity Zone Hit Targets */}
          {zonesVisible &&
            plottedZones.slice(0, 12).map((z, i) => (
              <button
                key={`z-${i}`}
                type="button"
                aria-label={`Activity zone ${z.h.relativeGain.toFixed(1)}x`}
                onClick={() => setSelectedItem({ kind: "zone", data: z.h })}
                className="absolute z-20 w-7 h-7 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{ left: `${z.x}%`, top: `${z.y}%` }}
              />
            ))}

          {/* Recent Quake Dots */}
          {quakesVisible &&
            plottedQuakes.map((q, i) => (
              <button
                key={`q-${i}`}
                type="button"
                aria-label={`M${q.ev.mag.toFixed(1)} quake`}
                onClick={() => setSelectedItem({ kind: "quake", data: q.ev })}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/80"
                style={{
                  left: `${q.x}%`,
                  top: `${q.y}%`,
                  width: `${q.r * 2}px`,
                  height: `${q.r * 2}px`,
                  backgroundColor: q.color,
                }}
              />
            ))}

          {/* City Pins */}
          {RADAR_CITIES.map((city) => (
            <button
              key={city.name}
              type="button"
              onClick={() => setSelectedItem({ kind: "city", data: city })}
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/80 border border-white/25 text-[0.59375rem] font-mono text-white whitespace-nowrap"
              style={{ left: `${city.x}%`, top: `${city.y}%` }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF]" />
              {city.name.includes("Hojai") ? "Kopili" : city.name}
            </button>
          ))}

          {/* Corner Spectrum Pills */}
          <div className="absolute top-2 left-2 z-10 px-1.5 py-0.5 rounded bg-black/75 border border-white/10 text-[0.5625rem] font-mono text-zinc-200 pointer-events-none">
            OPTICAL
          </div>
          <div className="absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded bg-black/80 border border-[#00F0FF]/35 text-[0.5625rem] font-mono text-[#00F0FF] pointer-events-none">
            NISAR L-BAND
          </div>

          {/* Drag Curtain Divider & Handle */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 w-px bg-white/90 z-30 pointer-events-none"
            style={{ left: `${sliderPos}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border border-white/60 bg-zinc-950/90 flex items-center justify-center text-white">
              <MoveHorizontal className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Compact Ground-Shift Scale Bar */}
        <div className="flex items-center gap-2.5 pt-0.5">
          <span className="text-[0.59375rem] font-mono text-zinc-500 uppercase tracking-wider whitespace-nowrap shrink-0">
            GROUND SHIFT
          </span>
          <span className="text-[0.59375rem] font-mono text-zinc-400 whitespace-nowrap shrink-0">
            0 mm
          </span>
          <div
            aria-hidden="true"
            className="h-1.5 flex-1 rounded-full"
            style={{
              background:
                "linear-gradient(90deg, #00F0FF 0%, #F59E0B 50%, #FF2A36 100%)",
            }}
          />
          <span className="text-[0.59375rem] font-mono text-zinc-400 whitespace-nowrap shrink-0">
            +15
          </span>
          <span className="text-[0.59375rem] font-mono text-zinc-400 whitespace-nowrap shrink-0">
            +30 mm
          </span>
        </div>

        {/* Toggle Pills Below Map */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuakesVisible((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-[0.65625rem] font-mono transition-colors ${
              quakesVisible
                ? "bg-[#00F0FF]/10 border-[#00F0FF]/35 text-[#00F0FF]"
                : "bg-white/[0.03] border-white/10 text-zinc-400"
            }`}
          >
            Quakes ({plottedQuakes.length})
          </button>
          <button
            type="button"
            onClick={() =>
              setZonesVisible((v) => {
                if (v && selectedItem?.kind === "zone") setSelectedItem(null);
                return !v;
              })
            }
            className={`px-3 py-1.5 rounded-lg border text-[0.65625rem] font-mono transition-colors ${
              zonesVisible
                ? "bg-[#F59E0B]/10 border-[#F59E0B]/35 text-[#F59E0B]"
                : "bg-white/[0.03] border-white/10 text-zinc-400"
            }`}
          >
            Activity Zones
          </button>
        </div>

        {/* Inline Detail Strip Below Map (No Cramped Floating Popovers) */}
        {selectedItem && (
          <div className="rounded-xl border border-white/10 bg-black/50 p-3 flex items-start justify-between gap-3">
            {selectedItem.kind === "city" && (
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">
                  {selectedItem.data.name}{" "}
                  <span className="text-[0.625rem] font-mono text-zinc-400 font-normal">
                    · {selectedItem.data.role}
                  </span>
                </div>
                <div className="text-[0.65625rem] font-mono text-[#00F0FF] mt-0.5">
                  {selectedItem.data.status}
                </div>
                <p className="text-[0.71875rem] text-zinc-400 font-light mt-1 leading-snug">
                  {selectedItem.data.details}
                </p>
              </div>
            )}
            {selectedItem.kind === "quake" && (
              <div className="min-w-0">
                <div className="text-xs font-mono font-semibold text-white">
                  M{selectedItem.data.mag.toFixed(1)} · {selectedItem.data.place}
                </div>
                <div className="text-[0.65625rem] font-mono text-zinc-400 mt-0.5">
                  Depth {selectedItem.data.depthKm.toFixed(1)} km · {selectedItem.data.source}
                </div>
              </div>
            )}
            {selectedItem.kind === "zone" && (
              <div className="min-w-0">
                <div className="text-xs font-mono font-semibold text-[#F59E0B]">
                  Higher Quake Activity · {selectedItem.data.relativeGain.toFixed(1)}× background
                </div>
                <div className="text-[0.65625rem] font-mono text-zinc-400 mt-0.5">
                  {selectedItem.data.lat.toFixed(2)}°N, {selectedItem.data.lon.toFixed(2)}°E · ETAS-i v1.4.1
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="shrink-0 text-[0.625rem] font-mono text-zinc-400 px-1.5 py-0.5 rounded border border-white/10"
            >
              Close
            </button>
          </div>
        )}
      </section>

      {/* Compact Continental Drift & Orbit Card */}
      <section className="rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-md p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-white">
            Continental Drift &amp; Next Passes
          </h3>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#00F0FF]/30 bg-[#00F0FF]/10 text-[0.625rem] font-mono text-[#00F0FF] whitespace-nowrap shrink-0">
            <ArrowUpRight className="w-3 h-3" />
            <span>NE DRIFT</span>
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {GNSS_STATIONS.map((st) => (
            <button
              key={st.code}
              type="button"
              onClick={() => {
                setStationCode(st.code);
                setAccumMicrons(0);
              }}
              className={`py-1.5 rounded-lg border text-[0.65625rem] font-mono font-medium transition-colors ${
                st.code === selectedStation.code
                  ? "bg-white/[0.10] border-white/25 text-white"
                  : "bg-white/[0.02] border-white/[0.08] text-zinc-400"
              }`}
            >
              {st.code}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-black/40 p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-white">{selectedStation.name}</div>
            <p className="text-[0.6875rem] text-zinc-400 font-light mt-0.5 leading-snug">
              {selectedStation.note}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-sm font-mono font-semibold text-[#00F0FF] whitespace-nowrap tabular-nums">
              {speedMmYr.toFixed(1)} mm/yr
            </div>
            <div className="text-[0.59375rem] font-mono text-zinc-400 mt-0.5 tabular-nums">
              +{accumMicrons.toFixed(3)} μm live
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-[0.59375rem] font-mono text-zinc-400">
              <Radio className="w-3 h-3 text-[#00F0FF]" />
              <span>NISAR L-BAND</span>
            </div>
            <div className="mt-1 text-xs font-mono font-semibold text-white tabular-nums">
              {nisarCountdown}
            </div>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-[0.59375rem] font-mono text-zinc-400">
              <Radio className="w-3 h-3 text-[#F59E0B]" />
              <span>SENTINEL-1C/D</span>
            </div>
            <div className="mt-1 text-xs font-mono font-semibold text-white tabular-nums">
              {s1Countdown}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
