"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Clock } from "lucide-react";
import {
  degreesLat,
  degreesLong,
  eciToGeodetic,
  gstime,
  propagate,
  twoline2satrec,
  type SatRec,
} from "satellite.js";

const KOPILI_LAT = 25.75;
const KOPILI_LON = 92.25;
const EARTH_RADIUS_KM = 6371.0;
const OVERPASS_RANGE_KM = 650.0;

interface TleSat {
  id: "nisar" | "sentinel-1c" | "sentinel-1d";
  name: string;
  line1: string;
  line2: string;
}

interface TlePayload {
  source: "CELESTRAK_LIVE" | "NOMINAL";
  fetchedAtUtc: string;
  satellites: TleSat[];
}

interface SatLiveState {
  satName: string;
  lat: number;
  lon: number;
  altKm: number;
  nextPassMs: number | null;
  minRangeKm: number | null;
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

function subpointAt(satrec: SatRec, date: Date): { lat: number; lon: number; altKm: number } | null {
  try {
    const pv = propagate(satrec, date);
    if (!pv || !pv.position || typeof pv.position === "boolean") return null;
    const gmst = gstime(date);
    const geo = eciToGeodetic(pv.position, gmst);
    const lat = degreesLat(geo.latitude);
    const lon = degreesLong(geo.longitude);
    const altKm = geo.height;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(altKm)) return null;
    return { lat, lon, altKm };
  } catch {
    return null;
  }
}

function findNextKopiliOverpass(
  satrec: SatRec,
  startMs: number
): { passMs: number; rangeKm: number } | null {
  const horizonSec = 12 * 86_400;
  const coarseStepSec = 120;
  let inPass = false;
  let bestRange = Infinity;
  let bestMs = startMs;

  for (let s = 0; s <= horizonSec; s += coarseStepSec) {
    const tMs = startMs + s * 1000;
    const pt = subpointAt(satrec, new Date(tMs));
    if (!pt) continue;
    const d = greatCircleKm(pt.lat, pt.lon, KOPILI_LAT, KOPILI_LON);
    if (d <= OVERPASS_RANGE_KM) {
      inPass = true;
      if (d < bestRange) {
        bestRange = d;
        bestMs = tMs;
      }
    } else if (inPass) {
      for (let rs = -120; rs <= 120; rs += 10) {
        const refMs = bestMs + rs * 1000;
        if (refMs < startMs) continue;
        const rpt = subpointAt(satrec, new Date(refMs));
        if (!rpt) continue;
        const rd = greatCircleKm(rpt.lat, rpt.lon, KOPILI_LAT, KOPILI_LON);
        if (rd < bestRange) {
          bestRange = rd;
          bestMs = refMs;
        }
      }
      return { passMs: bestMs, rangeKm: bestRange };
    }
  }
  return null;
}

function formatCountdown(remSec: number): { days: number; hours: number; minutes: number; seconds: number } {
  const s = Math.max(0, Math.floor(remSec));
  const days = Math.floor(s / 86_400);
  const hours = Math.floor((s % 86_400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  return { days, hours, minutes, seconds };
}

export default function SatellitePassCard() {
  const [selectedSat, setSelectedSat] = useState<"nisar" | "sentinel">("nisar");
  const [tlePayload, setTlePayload] = useState<TlePayload | null>(null);
  const [liveState, setLiveState] = useState<SatLiveState | null>(null);
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/tle", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as TlePayload;
        if (!cancelled) setTlePayload(data);
      })
      .catch(() => {
        // Silent fallback to nominal cadence
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const satrecs = useMemo(() => {
    if (!tlePayload || tlePayload.source !== "CELESTRAK_LIVE") return [];
    const parsed: Array<{ id: TleSat["id"]; name: string; satrec: SatRec }> = [];
    for (const sat of tlePayload.satellites) {
      try {
        parsed.push({
          id: sat.id,
          name: sat.name,
          satrec: twoline2satrec(sat.line1, sat.line2),
        });
      } catch {
        // Ignore malformed TLE
      }
    }
    return parsed;
  }, [tlePayload]);

  useEffect(() => {
    const candidates =
      selectedSat === "nisar"
        ? satrecs.filter((s) => s.id === "nisar")
        : satrecs.filter((s) => s.id === "sentinel-1c" || s.id === "sentinel-1d");

    let activePass: {
      id: TleSat["id"];
      name: string;
      satrec: SatRec;
      passMs: number;
      rangeKm: number;
    } | null = null;

    if (candidates.length > 0) {
      const scanStartMs = Date.now();
      for (const c of candidates) {
        const next = findNextKopiliOverpass(c.satrec, scanStartMs);
        if (next && (!activePass || next.passMs < activePass.passMs)) {
          activePass = { ...c, ...next };
        }
      }
      if (!activePass) {
        activePass = { ...candidates[0], passMs: 0, rangeKm: 0 };
      }
    }

    const tick = () => {
      const now = new Date();
      if (activePass) {
        const pt = subpointAt(activePass.satrec, now);
        if (pt) {
          setLiveState({
            satName: activePass.name,
            lat: pt.lat,
            lon: pt.lon,
            altKm: pt.altKm,
            nextPassMs: activePass.passMs > now.getTime() ? activePass.passMs : null,
            minRangeKm: activePass.passMs > now.getTime() ? activePass.rangeKm : null,
          });
        }
        if (activePass.passMs > now.getTime()) {
          setCountdown(formatCountdown((activePass.passMs - now.getTime()) / 1000));
          return;
        }
      } else {
        setLiveState(null);
      }

      const periodSec = selectedSat === "nisar" ? 12 * 3600 : 9.6 * 3600;
      const currentSec =
        (now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds()) % periodSec;
      setCountdown(formatCountdown(periodSec - currentSec));
    };

    const kickoff = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(kickoff);
      clearInterval(interval);
    };
  }, [satrecs, selectedSat]);

  const isLiveSgp4 = Boolean(liveState);

  return (
    <Card className="relative overflow-hidden border border-white/10 bg-zinc-950/70 backdrop-blur-md flex flex-col justify-between">
      <CardContent className="p-6 space-y-5">
        {/* Header Strip */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              <span>ORBITAL RADAR PATROL</span>
              {isLiveSgp4 && (
                <span className="px-1.5 py-0.2 rounded bg-[#00F0FF]/10 border border-[#00F0FF]/30 text-[#00F0FF] text-[9px] font-semibold">
                  LIVE SGP4
                </span>
              )}
            </div>
            <h3 className="text-base font-medium text-white tracking-tight">
              Satellites Scanning Over Northeast India
            </h3>
          </div>

          <div className="inline-flex shrink-0 p-0.5 rounded-lg bg-zinc-900 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setSelectedSat("nisar")}
              className={`px-3 py-1 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedSat === "nisar"
                  ? "bg-zinc-800 text-[#00F0FF] shadow-sm font-semibold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              NISAR · 12d
            </button>
            <button
              type="button"
              onClick={() => setSelectedSat("sentinel")}
              className={`px-3 py-1 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedSat === "sentinel"
                  ? "bg-zinc-800 text-white shadow-sm font-semibold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              S1-C/D · 6d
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

            <path d="M -20 220 Q 170 110 360 220 Z" fill="url(#earthGlowGrad)" />
            <path
              d="M -20 220 Q 170 128 360 220 Z"
              fill="url(#planetBodyGrad)"
              stroke="#00F0FF"
              strokeWidth="1.5"
              strokeOpacity="0.6"
            />

            <circle cx="170" cy="168" r="4" fill="#00F0FF" />
            <circle cx="170" cy="168" r="9" stroke="#00F0FF" strokeWidth="0.8" opacity="0.6">
              <animate attributeName="r" values="4;12;4" dur="2s" repeatCount="indefinite" />
            </circle>
            <text x="170" y="190" fill="#E2E8F0" fontSize="9" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">
              KOPILI FAULT GROUND TARGET (ASSAM)
            </text>

            <path
              d="M 15 130 Q 170 52 325 130"
              stroke={selectedSat === "sentinel" ? "#38BDF8" : "rgba(255,255,255,0.22)"}
              strokeWidth={selectedSat === "sentinel" ? "1.8" : "1"}
              strokeDasharray="4 3"
              strokeOpacity={selectedSat === "sentinel" ? 0.9 : 0.4}
            />
            <path
              d="M 15 95 Q 170 18 325 95"
              stroke={selectedSat === "nisar" ? "#00F0FF" : "rgba(255,255,255,0.22)"}
              strokeWidth={selectedSat === "nisar" ? "1.8" : "1"}
              strokeDasharray="5 3"
              strokeOpacity={selectedSat === "nisar" ? 0.9 : 0.4}
            />

            {selectedSat === "nisar" ? (
              <polygon points="220,56 142,168 198,168" fill="url(#nisarBeamGrad)" />
            ) : (
              <polygon points="115,92 142,168 198,168" fill="url(#sentinelBeamGrad)" />
            )}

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

            <g
              transform="translate(220, 56)"
              className={`transition-opacity duration-300 ${selectedSat === "nisar" ? "opacity-100" : "opacity-40"}`}
            >
              <rect x="-7" y="-4.5" width="14" height="9" fill="#00F0FF" rx="1.5" />
              <line x1="-17" y1="0" x2="-7" y2="0" stroke="#F59E0B" strokeWidth="3" />
              <line x1="7" y1="0" x2="17" y2="0" stroke="#F59E0B" strokeWidth="3" />
              <path d="M -10 6 Q 0 11 10 6" stroke="#00F0FF" strokeWidth="2.2" fill="none" />
              <text x="0" y="-9" fill="#00F0FF" fontSize="8.5" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">
                NISAR (747 km)
              </text>
            </g>
          </svg>

          <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded bg-black/85 border border-white/10 text-[10px] font-mono text-zinc-300 flex items-center gap-1.5 backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-[#00F0FF] animate-pulse" />
            <span>
              {liveState
                ? `${liveState.satName}: ${liveState.lat.toFixed(1)}°, ${liveState.lon.toFixed(1)}° · ${liveState.altKm.toFixed(0)} km`
                : `Scanning Altitude: ${selectedSat === "nisar" ? "747 km above Earth" : "693 km above Earth"}`}
            </span>
          </div>
        </div>

        {/* Live Countdown Clock */}
        <div className="flex items-center justify-between pt-1">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-400">
              <Clock className="size-3.5 text-zinc-500" />
              <span>
                {liveState?.nextPassMs
                  ? `NEXT KOPILI OVERPASS (${liveState.satName.toUpperCase()}):`
                  : "EST. NOMINAL REVISIT CYCLE:"}
              </span>
            </div>
            <div className="text-xl font-bold font-mono text-white tracking-tight">
              {countdown.days > 0 ? `${countdown.days}d ` : ""}
              {String(countdown.hours).padStart(2, "0")}h {String(countdown.minutes).padStart(2, "0")}m {String(countdown.seconds).padStart(2, "0")}s
            </div>
            <div className="text-[10px] font-mono text-zinc-500">
              {liveState?.nextPassMs
                ? `Closest approach ~${liveState.minRangeKm?.toFixed(0) ?? "—"} km · CelesTrak GP TLE`
                : `Illustrative cadence · ${selectedSat === "nisar" ? "NISAR 12-day repeat" : "Sentinel-1C/D 6-day dual constellation"}`}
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
