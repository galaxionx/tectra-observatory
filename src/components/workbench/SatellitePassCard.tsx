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

        {/* Panoramic Edge-to-Edge Dual-Orbit Viewport */}
        <div className="relative w-full h-[220px] sm:h-[240px] rounded-xl bg-[#04070d] border border-white/[0.06] overflow-hidden select-none">
          <svg
            className="w-full h-full block"
            viewBox="0 0 1000 240"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <radialGradient id="earthGlowGrad" cx="500" cy="300" r="245" gradientUnits="userSpaceOnUse">
                <stop offset="0.58" stopColor="#0284C7" stopOpacity="0.42" />
                <stop offset="0.82" stopColor="#00F0FF" stopOpacity="0.14" />
                <stop offset="1" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="planetBodyGrad" x1="500" y1="184" x2="500" y2="250" gradientUnits="userSpaceOnUse">
                <stop stopColor="#0F172A" />
                <stop offset="1" stopColor="#03060C" />
              </linearGradient>
              <linearGradient id="nisarBeamGrad" x1="585" y1="54" x2="500" y2="186" gradientUnits="userSpaceOnUse">
                <stop stopColor="#00F0FF" stopOpacity="0.28" />
                <stop offset="1" stopColor="#00F0FF" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="sentinelBeamGrad" x1="394" y1="96" x2="500" y2="186" gradientUnits="userSpaceOnUse">
                <stop stopColor="#E2E8F0" stopOpacity="0.22" />
                <stop offset="1" stopColor="#E2E8F0" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Atmospheric limb glow & wall-to-wall Earth curvature */}
            <path d="M -40 250 Q 500 122 1040 250 Z" fill="url(#earthGlowGrad)" />
            <path
              d="M -40 250 Q 500 122 1040 250 Z"
              fill="url(#planetBodyGrad)"
              stroke="#00F0FF"
              strokeWidth="1.4"
              strokeOpacity="0.55"
            />

            {/* Kopili Fault Ground Target */}
            <circle cx="500" cy="186" r="4.5" fill="#00F0FF" />
            <circle cx="500" cy="186" r="10" stroke="#00F0FF" strokeWidth="0.9" opacity="0.55">
              <animate attributeName="r" values="4.5;14;4.5" dur="2.4s" repeatCount="indefinite" />
            </circle>
            <text
              x="500"
              y="212"
              fill="#CBD5E1"
              fontSize="10.5"
              fontFamily="monospace"
              fontWeight="600"
              letterSpacing="1"
              textAnchor="middle"
            >
              KOPILI FAULT GROUND TARGET (ASSAM)
            </text>

            {/* Edge-to-Edge Lower Track: Sentinel-1C/D (693 km) */}
            <path
              d="M -30 156 Q 500 30 1030 156"
              stroke={selectedSat === "sentinel" ? "#38BDF8" : "rgba(255,255,255,0.22)"}
              strokeWidth={selectedSat === "sentinel" ? "1.8" : "1"}
              strokeDasharray="6 4"
              strokeOpacity={selectedSat === "sentinel" ? 0.9 : 0.45}
            />

            {/* Edge-to-Edge Upper Track: NISAR (747 km) */}
            <path
              d="M -30 122 Q 500 -18 1030 122"
              stroke={selectedSat === "nisar" ? "#00F0FF" : "rgba(255,255,255,0.22)"}
              strokeWidth={selectedSat === "nisar" ? "1.8" : "1"}
              strokeDasharray="6 4"
              strokeOpacity={selectedSat === "nisar" ? 0.9 : 0.45}
            />

            {/* Active Swath Cone */}
            {selectedSat === "nisar" ? (
              <polygon points="585,54 452,186 548,186" fill="url(#nisarBeamGrad)" />
            ) : (
              <polygon points="394,96 452,186 548,186" fill="url(#sentinelBeamGrad)" />
            )}

            {/* Spacecraft: Sentinel-1C/D sitting on lower track */}
            <g
              transform="translate(394, 96)"
              className={`transition-opacity duration-300 ${selectedSat === "sentinel" ? "opacity-100" : "opacity-45"}`}
            >
              <rect x="-8" y="-4.5" width="16" height="9" fill="#CBD5E1" rx="1.5" />
              <line x1="-22" y1="0" x2="-8" y2="0" stroke="#38BDF8" strokeWidth="3" />
              <line x1="8" y1="0" x2="22" y2="0" stroke="#38BDF8" strokeWidth="3" />
              <text
                x="0"
                y="-12"
                fill="#E2E8F0"
                fontSize="10.5"
                fontFamily="monospace"
                fontWeight="600"
                textAnchor="middle"
              >
                Sentinel-1C/D (693 km)
              </text>
            </g>

            {/* Spacecraft: NISAR sitting on upper track */}
            <g
              transform="translate(585, 54)"
              className={`transition-opacity duration-300 ${selectedSat === "nisar" ? "opacity-100" : "opacity-45"}`}
            >
              <rect x="-9" y="-5.5" width="18" height="11" fill="#00F0FF" rx="1.5" />
              <line x1="-24" y1="0" x2="-9" y2="0" stroke="#F59E0B" strokeWidth="3.2" />
              <line x1="9" y1="0" x2="24" y2="0" stroke="#F59E0B" strokeWidth="3.2" />
              <path d="M -12 8 Q 0 14 12 8" stroke="#00F0FF" strokeWidth="2.4" fill="none" />
              <text
                x="0"
                y="-13"
                fill="#00F0FF"
                fontSize="11"
                fontFamily="monospace"
                fontWeight="700"
                textAnchor="middle"
              >
                NISAR (747 km)
              </text>
            </g>
          </svg>

          {/* Subtle Horizontal Edge Fade Vignettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#04070d] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#04070d] to-transparent"
          />

          <div className="z-10 absolute top-2.5 left-2.5 px-2.5 py-1 rounded bg-black/85 border border-white/10 text-[10px] font-mono text-zinc-300 flex items-center gap-1.5 backdrop-blur-md">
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
