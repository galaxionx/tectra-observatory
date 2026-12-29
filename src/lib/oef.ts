import gemFaultsData from "@/data/ne_india_gem_faults_compact.json";
import type {
  OefCityShaking,
  OefForecast,
  OefHorizonForecast,
  OefSpatialHotspot,
} from "@/lib/telemetry-types";

export interface OefEventInput {
  mag: number;
  magType?: string | null;
  lat: number;
  lon: number;
  depthKm: number;
  timeMs: number;
}

export interface Trailing365Counts {
  m3Count365d: number;
  m4Count365d: number;
  source?: string;
}

interface CompactGemFault {
  n: string;
  s: string;
  lat: number;
  lon: number;
  st: number;
  len: number;
  p: number[][];
}

export const KOPILI_CENTER = { lat: 25.75, lon: 92.25 } as const;
export const KOPILI_RADIUS_KM = 250.0;
const EARTH_RADIUS_KM = 6371.0;

// RadarViewport geographic bounds for 0.1-deg hotspot export
const HOTSPOT_BBOX = {
  minLat: 25.0,
  maxLat: 26.8,
  minLon: 91.1,
  maxLon: 93.5,
} as const;

// Exact fitted AnisotropicETASi-v1.2 parameters (2000-2020 NE India, Mc = 4.5)
export const ETAS_V1_2_PARAMS = {
  muScale: 0.086718,
  k0: 0.013545,
  a: 1.5374,
  cDays: 0.01207,
  pOmori: 1.01,
  tauDays: 1200.0,
  dKm: 7.303,
  gammaSpatial: 0.0881,
  rhoSpatial: 0.8149,
  betaGr: 2.3865,
  mc: 4.5,
  mTrigger: 3.0,
  branchingRatio: 0.414,
  kopiliBgFraction: 0.16841,
  shallowWeightNorm: 1.30146,
  deepWeightNorm: 0.73561,
} as const;

// Blind-verified ETAS-i v1.4.1 spatial kernel (dense 9,223-event catalog, S-IGPE +0.6255)
export const ETAS_V1_4_1_SPATIAL = {
  dKm: 7.413,
  gammaSpatial: 0.05,
  rhoSpatial: 0.6352,
} as const;

// 4 target Assam-Meghalaya cities with NEHRP site classes (matches TECTRA shaking.py)
export const TARGET_CITIES: ReadonlyArray<{
  id: string;
  name: string;
  lat: number;
  lon: number;
  siteClass: string;
  siteLabel: string;
  siteAmpMmi: number;
}> = [
  { id: "guwahati", name: "Guwahati", lat: 26.1445, lon: 91.7362, siteClass: "C/D", siteLabel: "Brahmaputra Valley Soil", siteAmpMmi: 0.25 },
  { id: "shillong", name: "Shillong", lat: 25.5788, lon: 91.8933, siteClass: "B", siteLabel: "Plateau Bedrock", siteAmpMmi: 0.0 },
  { id: "hojai_kopili", name: "Hojai / Kopili", lat: 25.983, lon: 92.85, siteClass: "C", siteLabel: "Kopili Basin Soil", siteAmpMmi: 0.2 },
  { id: "tezpur", name: "Tezpur", lat: 26.6528, lon: 92.7926, siteClass: "D", siteLabel: "Floodplain Alluvium", siteAmpMmi: 0.3 },
];

const MW_BIN_CENTERS = Array.from({ length: 14 }, (_, i) => 3.125 + i * 0.25);
const MW_BIN_HALF = 0.125;

// 12 calibrated seismogenic receiver nodes matching TECTRA src/tectra/oef/coulomb.py
export const NE_INDIA_RECEIVER_NODES: ReadonlyArray<{
  name: string;
  faultSystem: "Kopili" | "Dauki" | "Shillong";
  lat: number;
  lon: number;
  depthKm: number;
  strikeDeg: number;
  dipDeg: number;
  rakeDeg: number;
}> = [
  { name: "Kopili North", faultSystem: "Kopili", lat: 26.7, lon: 92.05, depthKm: 15.0, strikeDeg: 148.0, dipDeg: 75.0, rakeDeg: 170.0 },
  { name: "Sonitpur", faultSystem: "Kopili", lat: 26.4, lon: 92.12, depthKm: 15.0, strikeDeg: 148.0, dipDeg: 75.0, rakeDeg: 170.0 },
  { name: "Nagaon", faultSystem: "Kopili", lat: 26.08, lon: 92.18, depthKm: 15.0, strikeDeg: 148.0, dipDeg: 75.0, rakeDeg: 170.0 },
  { name: "Kopili Core", faultSystem: "Kopili", lat: 25.75, lon: 92.25, depthKm: 15.0, strikeDeg: 148.0, dipDeg: 75.0, rakeDeg: 170.0 },
  { name: "Kopili South", faultSystem: "Kopili", lat: 25.35, lon: 92.5, depthKm: 15.0, strikeDeg: 148.0, dipDeg: 75.0, rakeDeg: 170.0 },
  { name: "Barak-Kopili", faultSystem: "Kopili", lat: 24.95, lon: 92.75, depthKm: 15.0, strikeDeg: 148.0, dipDeg: 75.0, rakeDeg: 170.0 },
  { name: "Dauki West", faultSystem: "Dauki", lat: 25.15, lon: 90.6, depthKm: 18.0, strikeDeg: 92.0, dipDeg: 55.0, rakeDeg: 90.0 },
  { name: "Dauki Central", faultSystem: "Dauki", lat: 25.15, lon: 91.45, depthKm: 18.0, strikeDeg: 92.0, dipDeg: 55.0, rakeDeg: 90.0 },
  { name: "Dauki East", faultSystem: "Dauki", lat: 25.12, lon: 92.15, depthKm: 18.0, strikeDeg: 92.0, dipDeg: 55.0, rakeDeg: 90.0 },
  { name: "Oldham West", faultSystem: "Shillong", lat: 25.75, lon: 90.65, depthKm: 15.0, strikeDeg: 112.0, dipDeg: 57.0, rakeDeg: 90.0 },
  { name: "Shillong Plateau", faultSystem: "Shillong", lat: 25.6, lon: 91.4, depthKm: 15.0, strikeDeg: 112.0, dipDeg: 57.0, rakeDeg: 90.0 },
  { name: "Oldham East", faultSystem: "Shillong", lat: 25.55, lon: 91.9, depthKm: 15.0, strikeDeg: 112.0, dipDeg: 57.0, rakeDeg: 90.0 },
];

interface FaultSegment {
  xKm: number;
  yKm: number;
  strikeDeg: number;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const p1 = toRad(lat1);
  const p2 = toRad(lat2);
  const dp = p2 - p1;
  const dl = toRad(lon2 - lon1);
  const a =
    Math.sin(dp * 0.5) * Math.sin(dp * 0.5) +
    Math.cos(p1) * Math.cos(p2) * Math.sin(dl * 0.5) * Math.sin(dl * 0.5);
  const clamped = Math.min(1, Math.max(0, a));
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(clamped), Math.sqrt(1 - clamped));
}

function latLonToLocalKm(
  lat: number,
  lon: number,
  centerLat: number = KOPILI_CENTER.lat,
  centerLon: number = KOPILI_CENTER.lon
): [number, number] {
  const cosLat = Math.cos(toRad(centerLat));
  return [
    (lon - centerLon) * 111.32 * cosLat,
    (lat - centerLat) * 111.0,
  ];
}

function segmentStrikeDeg(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const midLat = toRad(0.5 * (lat1 + lat2));
  const dx = (lon2 - lon1) * Math.cos(midLat);
  const dy = lat2 - lat1;
  if (Math.abs(dx) < 1e-12 && Math.abs(dy) < 1e-12) return 0;
  return (((Math.atan2(dx, dy) * 180) / Math.PI) % 180 + 180) % 180;
}

// All 135 real GEM Global Active Faults segments clipped to NE India (16.8 KB compact table)
const FAULT_SEGMENTS: FaultSegment[] = (() => {
  const faults = gemFaultsData as CompactGemFault[];
  const out: FaultSegment[] = [];
  for (const fault of faults) {
    if (Array.isArray(fault.p) && fault.p.length >= 2) {
      for (let i = 0; i < fault.p.length - 1; i++) {
        const [lat1, lon1] = fault.p[i];
        const [lat2, lon2] = fault.p[i + 1];
        const [xKm, yKm] = latLonToLocalKm(0.5 * (lat1 + lat2), 0.5 * (lon1 + lon2));
        out.push({ xKm, yKm, strikeDeg: segmentStrikeDeg(lat1, lon1, lat2, lon2) });
      }
    } else if (Number.isFinite(fault.lat) && Number.isFinite(fault.lon)) {
      const [xKm, yKm] = latLonToLocalKm(fault.lat, fault.lon);
      out.push({ xKm, yKm, strikeDeg: Number.isFinite(fault.st) ? fault.st : 0 });
    }
  }
  return out;
})();

export const GEM_FAULT_COUNT = (gemFaultsData as CompactGemFault[]).length;

function nearestFaultStrike(
  lat: number,
  lon: number,
  maxDistKm = 60.0
): number | null {
  const [ex, ey] = latLonToLocalKm(lat, lon);
  let bestD2 = Infinity;
  let bestStrike = 0;
  for (const seg of FAULT_SEGMENTS) {
    const dx = ex - seg.xKm;
    const dy = ey - seg.yKm;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestStrike = seg.strikeDeg;
    }
  }
  return Math.sqrt(bestD2) <= maxDistKm ? bestStrike : null;
}

// Precompute exact 0.1-deg Kopili 250 km evaluation cells matching Python build_kopili_eval_grid()
const KOPILI_GRID_STEP = 0.1;
const KOPILI_CELL_AREA_KM2 =
  111.0 *
  KOPILI_GRID_STEP *
  (111.32 * Math.cos(toRad(KOPILI_CENTER.lat)) * KOPILI_GRID_STEP);

interface EvalCell {
  lat: number;
  lon: number;
  xKm: number;
  yKm: number;
  inHotspotBox: boolean;
}

const KOPILI_EVAL_CELLS: EvalCell[] = (() => {
  const cells: EvalCell[] = [];
  for (let lat = 23.5; lat <= 28.001; lat += KOPILI_GRID_STEP) {
    const rLat = Number(lat.toFixed(1));
    for (let lon = 90.0; lon <= 94.501; lon += KOPILI_GRID_STEP) {
      const rLon = Number(lon.toFixed(1));
      if (haversineKm(rLat, rLon, KOPILI_CENTER.lat, KOPILI_CENTER.lon) <= KOPILI_RADIUS_KM) {
        const [xKm, yKm] = latLonToLocalKm(rLat, rLon);
        const inHotspotBox =
          rLat >= HOTSPOT_BBOX.minLat &&
          rLat <= HOTSPOT_BBOX.maxLat &&
          rLon >= HOTSPOT_BBOX.minLon &&
          rLon <= HOTSPOT_BBOX.maxLon;
        cells.push({ lat: rLat, lon: rLon, xKm, yKm, inHotspotBox });
      }
    }
  }
  return cells;
})();

const HOTSPOT_CELL_INDICES: number[] = KOPILI_EVAL_CELLS.reduce<number[]>(
  (acc, cell, idx) => {
    if (cell.inHotspotBox) acc.push(idx);
    return acc;
  },
  []
);

/** Homogenize heterogeneous magnitude scales to Mw (NE India OR / Scordilis 2006 / Das & Meneses 2021). */
export function homogenizeToMw(
  mag: number,
  magType?: string | null
): { mw: number; fallback: boolean } {
  const m = Number(mag);
  const mt = (magType ?? "").trim().toLowerCase();
  if (!Number.isFinite(m)) return { mw: 0, fallback: true };
  if (mt === "mw" || mt === "mww" || mt === "mwc" || mt === "mwb" || mt === "mwr") {
    return { mw: m, fallback: false };
  }
  if (mt === "mb" || mt === "mb_lg") {
    return { mw: 1.02 * m + 0.082, fallback: false };
  }
  if (mt === "ml" || mt === "mlv" || mt === "mlr") {
    return { mw: 0.94 * m + 0.37, fallback: false };
  }
  if (mt === "ms" || mt === "ms_20") {
    return { mw: m <= 6.1 ? 0.67 * m + 2.07 : 0.99 * m + 0.08, fallback: false };
  }
  if (mt === "md") {
    return { mw: 0.742 * m + 1.565, fallback: false };
  }
  return { mw: m, fallback: true };
}

/** Exact van der Elst (2021) b+ estimator using positive successive magnitude differences. */
export function computeBPositive(
  magsAsc: number[],
  minDiff = 0.2,
  minPairs = 10
): { bPlus: number | null; bSe: number | null; nPairs: number } {
  const clean = magsAsc.filter((v) => Number.isFinite(v));
  if (clean.length < 2) return { bPlus: null, bSe: null, nPairs: 0 };

  let sum = 0;
  let nPairs = 0;
  for (let i = 0; i < clean.length - 1; i++) {
    const dm = clean[i + 1] - clean[i];
    if (dm >= minDiff) {
      sum += dm;
      nPairs += 1;
    }
  }
  if (nPairs < minPairs) return { bPlus: null, bSe: null, nPairs };
  const excess = sum / nPairs - minDiff;
  if (excess <= 1e-6) return { bPlus: null, bSe: null, nPairs };
  const bPlus = Math.LOG10E / excess;
  const bSe = bPlus / Math.sqrt(nPairs);
  return {
    bPlus: Number(bPlus.toFixed(4)),
    bSe: Number(bSe.toFixed(4)),
    nPairs,
  };
}

/** Fixed event-count rolling b+ estimator (default N=50 / 250) matching TECTRA b_positive.py. */
export function computeEventCountBPositive(
  eventsAsc: OefEventInput[],
  shortN = 50,
  longN = 250,
  minDiff = 0.2,
  minPairs = 12
): {
  bPlusN50: number | null;
  bPlusSe: number | null;
  bPlusN250: number | null;
  deltaBPlusN: number | null;
  nPairsShort: number;
  spanDays: number;
} {
  const sorted = [...eventsAsc]
    .filter((ev) => Number.isFinite(ev.timeMs) && Number.isFinite(ev.mag))
    .sort((a, b) => a.timeMs - b.timeMs);

  const kop = sorted.filter(
    (ev) => haversineKm(ev.lat, ev.lon, KOPILI_CENTER.lat, KOPILI_CENTER.lon) <= KOPILI_RADIUS_KM
  );
  const pool = kop.length >= shortN ? kop : sorted;

  const shortSlice = pool.slice(Math.max(0, pool.length - shortN));
  const longSlice = pool.slice(Math.max(0, pool.length - longN));

  const shortRes = computeBPositive(
    shortSlice.map((ev) => homogenizeToMw(ev.mag, ev.magType).mw),
    minDiff,
    minPairs
  );
  const longRes = computeBPositive(
    longSlice.map((ev) => homogenizeToMw(ev.mag, ev.magType).mw),
    minDiff,
    minPairs
  );

  const deltaBPlusN =
    shortRes.bPlus !== null && longRes.bPlus !== null
      ? Number((shortRes.bPlus - longRes.bPlus).toFixed(4))
      : null;

  const spanDays =
    shortSlice.length >= 2
      ? Number(
          Math.max(
            0,
            (shortSlice[shortSlice.length - 1].timeMs - shortSlice[0].timeMs) / 86_400_000
          ).toFixed(2)
        )
      : 0;

  return {
    bPlusN50: shortRes.bPlus,
    bPlusSe: shortRes.bSe,
    bPlusN250: longRes.bPlus,
    deltaBPlusN,
    nPairsShort: shortRes.nPairs,
    spanDays,
  };
}

function faultVectors(
  strikeDeg: number,
  dipDeg: number,
  rakeDeg: number
): { n: [number, number, number]; s: [number, number, number] } {
  const phi = toRad(strikeDeg);
  const delta = toRad(dipDeg);
  const lam = toRad(rakeDeg);

  let n: [number, number, number] = [
    -Math.sin(delta) * Math.cos(phi),
    Math.sin(delta) * Math.sin(phi),
    Math.cos(delta),
  ];
  const uStrike: [number, number, number] = [Math.sin(phi), Math.cos(phi), 0];
  const uDip: [number, number, number] = [
    -Math.cos(delta) * Math.cos(phi),
    Math.cos(delta) * Math.sin(phi),
    Math.sin(delta),
  ];
  let s: [number, number, number] = [
    Math.cos(lam) * uStrike[0] + Math.sin(lam) * uDip[0],
    Math.cos(lam) * uStrike[1] + Math.sin(lam) * uDip[1],
    Math.cos(lam) * uStrike[2] + Math.sin(lam) * uDip[2],
  ];
  const normN = Math.max(Math.hypot(n[0], n[1], n[2]), 1e-12);
  const normS = Math.max(Math.hypot(s[0], s[1], s[2]), 1e-12);
  n = [n[0] / normN, n[1] / normN, n[2] / normN];
  s = [s[0] / normS, s[1] / normS, s[2] / normS];
  return { n, s };
}

function singleSourceDcfsKpa(
  srcDxKm: number,
  srcDyKm: number,
  srcDepthKm: number,
  mw: number,
  srcStrikeDeg = 148.0,
  srcDipDeg = 75.0,
  srcRakeDeg = 170.0,
  receiverDepthKm = 15.0,
  receiverStrikeDeg = 148.0,
  receiverDipDeg = 75.0,
  receiverRakeDeg = 170.0,
  muPrime = 0.4,
  minSoftenKm = 0.0,
  nu = 0.25
): number {
  const rx = -srcDxKm * 1000.0;
  const ry = -srcDyKm * 1000.0;
  const rz = -(receiverDepthKm - srcDepthKm) * 1000.0;

  const m0 = Math.pow(10, 1.5 * mw + 9.05);
  const lengthKm = Math.min(85.0, Math.max(1.5, Math.pow(10, -2.44 + 0.59 * mw)));
  const softenM = Math.max(0.5 * lengthKm, minSoftenKm) * 1000.0;

  const r2 = rx * rx + ry * ry + rz * rz + softenM * softenM;
  const r = Math.sqrt(Math.max(r2, 1.0));
  const r3 = r * r2;
  const g: [number, number, number] = [rx / r, ry / r, rz / r];

  const src = faultVectors(srcStrikeDeg, srcDipDeg, srcRakeDeg);
  const rec = faultVectors(receiverStrikeDeg, receiverDipDeg, receiverRakeDeg);

  // Symmetric double-couple moment tensor M_pq = M0 * (n_p s_q + n_q s_p)
  const m: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      m[i][j] = m0 * (src.n[i] * src.s[j] + src.s[i] * src.n[j]);
    }
  }

  const mg: [number, number, number] = [
    m[0][0] * g[0] + m[0][1] * g[1] + m[0][2] * g[2],
    m[1][0] * g[0] + m[1][1] * g[1] + m[1][2] * g[2],
    m[2][0] * g[0] + m[2][1] * g[1] + m[2][2] * g[2],
  ];
  const mgg = g[0] * mg[0] + g[1] * mg[1] + g[2] * mg[2];
  const c1 = 1.0 / (4.0 * Math.PI * (1.0 - nu) * r3);
  const k = 1.0 - 2.0 * nu;

  const sigma: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const termSym = k * (mg[i] * g[j] + g[i] * mg[j] - m[i][j]);
      const termIso = i === j ? k * mgg : 0;
      const termRad = 5.0 * mgg * g[i] * g[j] - (mg[i] * g[j] + g[i] * mg[j]);
      sigma[i][j] = -c1 * (3.0 * termSym - 3.0 * termIso - 3.0 * termRad);
    }
  }

  const traction: [number, number, number] = [
    sigma[0][0] * rec.n[0] + sigma[0][1] * rec.n[1] + sigma[0][2] * rec.n[2],
    sigma[1][0] * rec.n[0] + sigma[1][1] * rec.n[1] + sigma[1][2] * rec.n[2],
    sigma[2][0] * rec.n[0] + sigma[2][1] * rec.n[1] + sigma[2][2] * rec.n[2],
  ];
  const deltaTau =
    traction[0] * rec.s[0] + traction[1] * rec.s[1] + traction[2] * rec.s[2];
  const deltaSigmaN =
    traction[0] * rec.n[0] + traction[1] * rec.n[1] + traction[2] * rec.n[2];
  return (deltaTau + muPrime * deltaSigmaN) / 1000.0;
}

/** 3D depth-weighted cumulative static Coulomb stress change (dCFS, kPa) onto Kopili fault. */
export function computeKopiliDcfsKpa(
  events: OefEventInput[],
  nowMs: number,
  lookbackDays = 30.0,
  minMw = 4.2
): { dcfsTotalKpa: number; dcfsShallowKpa: number; nLoadingEvents: number } {
  const cutoffMs = nowMs - lookbackDays * 86_400_000;
  let totalKpa = 0;
  let shallowKpa = 0;
  let nLoadingEvents = 0;

  for (const ev of events) {
    if (ev.timeMs < cutoffMs || ev.timeMs >= nowMs) continue;
    const { mw } = homogenizeToMw(ev.mag, ev.magType);
    if (!Number.isFinite(mw) || mw < minMw) continue;

    const [dxKm, dyKm] = latLonToLocalKm(ev.lat, ev.lon);
    const strike = nearestFaultStrike(ev.lat, ev.lon, 60.0) ?? 148.0;
    const val = singleSourceDcfsKpa(dxKm, dyKm, Math.max(0, ev.depthKm), mw, strike);
    if (!Number.isFinite(val)) continue;
    totalKpa += val;
    if (ev.depthKm <= 35.0) shallowKpa += val;
    if (val > 0) nLoadingEvents += 1;
  }

  return {
    dcfsTotalKpa: Number(totalKpa.toFixed(4)),
    dcfsShallowKpa: Number(shallowKpa.toFixed(4)),
    nLoadingEvents,
  };
}

/** 12-node multi-fault 3D double-couple dCFS (Kopili 6, Dauki 3, Shillong/Oldham 3) with 3 km floor. */
export function computeMultinodeDcfsKpa(
  events: OefEventInput[],
  nowMs: number,
  lookbackDays = 60.0,
  minMw = 3.5,
  maxSourceDistKm = 120.0,
  muPrime = 0.4,
  minSoftenKm = 3.0
): {
  peakPositiveDcfsKpa: number;
  peakNodeName: string;
  peakFaultSystem: string;
  kopiliCoreDcfsKpa: number;
  meanKopiliDcfsKpa: number;
  nSourceEvents: number;
} {
  const cutoffMs = nowMs - lookbackDays * 86_400_000;
  const sources = events
    .filter((ev) => ev.timeMs >= cutoffMs && ev.timeMs < nowMs)
    .map((ev) => ({
      lat: ev.lat,
      lon: ev.lon,
      depthKm: Math.max(0, ev.depthKm),
      mw: homogenizeToMw(ev.mag, ev.magType).mw,
      strike: nearestFaultStrike(ev.lat, ev.lon, 60.0),
    }))
    .filter((s) => Number.isFinite(s.mw) && s.mw >= minMw);

  if (sources.length === 0) {
    return {
      peakPositiveDcfsKpa: 0,
      peakNodeName: "Kopili Core",
      peakFaultSystem: "Kopili",
      kopiliCoreDcfsKpa: 0,
      meanKopiliDcfsKpa: 0,
      nSourceEvents: 0,
    };
  }

  let peakPos = -1.0;
  let peakNodeName = "Kopili Core";
  let peakFaultSystem = "Kopili";
  let kopiliCoreVal = 0;
  const kopiliVals: number[] = [];
  const usedIdx = new Set<number>();

  for (const node of NE_INDIA_RECEIVER_NODES) {
    let acc = 0;
    for (let i = 0; i < sources.length; i++) {
      const s = sources[i];
      if (haversineKm(s.lat, s.lon, node.lat, node.lon) > maxSourceDistKm) continue;
      usedIdx.add(i);
      const [sx, sy] = latLonToLocalKm(s.lat, s.lon, node.lat, node.lon);
      const val = singleSourceDcfsKpa(
        sx,
        sy,
        s.depthKm,
        s.mw,
        s.strike ?? node.strikeDeg,
        node.dipDeg,
        node.rakeDeg,
        node.depthKm,
        node.strikeDeg,
        node.dipDeg,
        node.rakeDeg,
        muPrime,
        minSoftenKm
      );
      if (Number.isFinite(val)) acc += val;
    }
    if (node.faultSystem === "Kopili") kopiliVals.push(acc);
    if (node.name === "Kopili Core") kopiliCoreVal = acc;
    if (acc > peakPos) {
      peakPos = acc;
      peakNodeName = node.name;
      peakFaultSystem = node.faultSystem;
    }
  }

  const meanKopili =
    kopiliVals.length > 0
      ? kopiliVals.reduce((a, b) => a + b, 0) / kopiliVals.length
      : 0;

  return {
    peakPositiveDcfsKpa: Number(Math.max(0, peakPos).toFixed(4)),
    peakNodeName: peakPos > 0 ? peakNodeName : "Kopili Core",
    peakFaultSystem: peakPos > 0 ? peakFaultSystem : "Kopili",
    kopiliCoreDcfsKpa: Number(kopiliCoreVal.toFixed(4)),
    meanKopiliDcfsKpa: Number(meanKopili.toFixed(4)),
    nSourceEvents: usedIdx.size,
  };
}

function temporalKernel(dtDays: number): number {
  const dt = Math.max(dtDays, 0);
  return (
    Math.exp(-dt / ETAS_V1_2_PARAMS.tauDays) /
    Math.pow(dt + ETAS_V1_2_PARAMS.cDays, ETAS_V1_2_PARAMS.pOmori)
  );
}

const QUAD_U = [0.0, 0.01, 0.03, 0.07, 0.14, 0.25, 0.4, 0.58, 0.76, 0.9, 1.0];

function temporalIntegralFromAge(ageDays: number, horizonDays: number): number {
  let sum = 0;
  let prevS = ageDays;
  let prevV = temporalKernel(prevS);
  for (let i = 1; i < QUAD_U.length; i++) {
    const curS = ageDays + horizonDays * QUAD_U[i];
    const curV = temporalKernel(curS);
    sum += 0.5 * (prevV + curV) * (curS - prevS);
    prevS = curS;
    prevV = curV;
  }
  return sum;
}

function spatialKernel(
  dxKm: number,
  dyKm: number,
  mParent: number,
  strikeDeg: number | null,
  dKm: number = ETAS_V1_2_PARAMS.dKm,
  gammaSpatial: number = ETAS_V1_2_PARAMS.gammaSpatial,
  rhoSpatial: number = ETAS_V1_2_PARAMS.rhoSpatial
): number {
  const p = ETAS_V1_2_PARAMS;
  let rEll2: number;
  if (strikeDeg !== null) {
    const phi = toRad(strikeDeg);
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    const uPar = dxKm * sinP + dyKm * cosP;
    const uPerp = -dxKm * cosP + dyKm * sinP;
    rEll2 = (uPar * uPar) / 3.0 + 3.0 * (uPerp * uPerp);
  } else {
    rEll2 = dxKm * dxKm + dyKm * dyKm;
  }
  const ell =
    Math.max(dKm, 0.2) *
    Math.pow(10, gammaSpatial * Math.max(mParent - p.mc, 0));
  const ell2 = ell * ell;
  return (
    (rhoSpatial / (Math.PI * ell2)) *
    Math.pow(1 + rEll2 / ell2, -(1 + rhoSpatial))
  );
}

// Abramowitz & Stegun (7.1.26) erf/erfc approximation (max error ~1.5e-7, zero deps)
function erfcApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1.0 / (1.0 + 0.3275911 * ax);
  const y =
    1.0 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-ax * ax);
  return 1.0 - sign * y;
}

/** Allen, Wald & Worden (2012) Rhypo IPE returning median MMI and sigma. */
export function predictMmiAllen2012(
  mw: number,
  rHypoKm: number,
  siteAmpMmi = 0.0
): { mmiMed: number; sigmaMmi: number } {
  const r = Math.max(rHypoKm, 0.1);
  const rM = Math.max(1.0, -0.209 + 2.042 * Math.exp(mw - 5.0));
  const rEff = Math.sqrt(r * r + rM * rM);
  const farTerm = r > 50.0 ? 0.078 * Math.log(r / 50.0) : 0.0;
  const mmiMed = 2.085 + 1.428 * mw - 1.402 * Math.log(rEff) + farTerm + siteAmpMmi;
  const sigmaMmi = 0.82 + 0.37 / (1.0 + (r / 22.9) * (r / 22.9));
  return { mmiMed, sigmaMmi };
}

function getShakingLevelLabel(probPct: number): string {
  if (probPct >= 60.0) return "High";
  if (probPct >= 35.0) return "Elevated";
  if (probPct >= 15.0) return "Moderate";
  return "Low";
}

/** Pure-physics 7-day city MMI III+ / IV+ exceedance integrator matching TECTRA shaking.py. */
export function computeCityShakingOutlook(
  gridLats: number[],
  gridLons: number[],
  cellRates7d: number[],
  shallowFrac = 0.8,
  betaGr: number = ETAS_V1_2_PARAMS.betaGr,
  baselineGridRates7d?: number[]
): OefCityShaking[] {
  const rawW = MW_BIN_CENTERS.map((mc) => {
    const lo = mc - MW_BIN_HALF;
    const hi = mc + MW_BIN_HALF;
    return Math.max(0, Math.exp(-betaGr * (lo - 3.0)) - Math.exp(-betaGr * (hi - 3.0)));
  });
  const wSum = Math.max(
    rawW.reduce((a, b) => a + b, 0),
    1e-12
  );
  const pGr = rawW.map((w) => w / wSum);
  const fSh = Math.min(1, Math.max(0, shallowFrac));
  const fDp = 1 - fSh;
  const invSqrt2 = 1 / Math.SQRT2;
  const meanRate =
    cellRates7d.length > 0
      ? cellRates7d.reduce((a, b) => a + Math.max(0, b), 0) / cellRates7d.length
      : 0;

  return TARGET_CITIES.map((city) => {
    let lam3 = 0;
    let lam4 = 0;
    let baseLam3 = 0;

    for (let i = 0; i < gridLats.length; i++) {
      const dEpi = haversineKm(gridLats[i], gridLons[i], city.lat, city.lon);
      if (dEpi > 250.0) continue;
      const rc = Math.max(0, cellRates7d[i] ?? 0);
      const rb = baselineGridRates7d ? Math.max(0, baselineGridRates7d[i] ?? 0) : meanRate;

      const rSh = Math.sqrt(dEpi * dEpi + 225.0);
      const rDp = Math.sqrt(dEpi * dEpi + 2025.0);
      let p3 = 0;
      let p4 = 0;
      for (let m = 0; m < MW_BIN_CENTERS.length; m++) {
        const mw = MW_BIN_CENTERS[m];
        const pm = pGr[m];
        const sh = predictMmiAllen2012(mw, rSh, city.siteAmpMmi);
        const dp = predictMmiAllen2012(mw, rDp, city.siteAmpMmi);
        const shP3 = 0.5 * erfcApprox(((3.0 - sh.mmiMed) / sh.sigmaMmi) * invSqrt2);
        const dpP3 = 0.5 * erfcApprox(((3.0 - dp.mmiMed) / dp.sigmaMmi) * invSqrt2);
        const shP4 = 0.5 * erfcApprox(((4.0 - sh.mmiMed) / sh.sigmaMmi) * invSqrt2);
        const dpP4 = 0.5 * erfcApprox(((4.0 - dp.mmiMed) / dp.sigmaMmi) * invSqrt2);
        p3 += pm * (fSh * shP3 + fDp * dpP3);
        p4 += pm * (fSh * shP4 + fDp * dpP4);
      }
      lam3 += rc * p3;
      lam4 += rc * p4;
      baseLam3 += rb * p3;
    }

    const probMmi3 = Number(Math.min(99.9, Math.max(0, (1 - Math.exp(-lam3)) * 100)).toFixed(2));
    const probMmi4 = Number(Math.min(99.9, Math.max(0, (1 - Math.exp(-lam4)) * 100)).toFixed(2));
    const rateRatio = baseLam3 > 1e-9 ? Number((lam3 / baseLam3).toFixed(2)) : 1.0;

    return {
      id: city.id,
      name: city.name,
      lat: city.lat,
      lon: city.lon,
      siteClass: city.siteClass,
      siteLabel: city.siteLabel,
      probMmi3_7d: probMmi3,
      probMmi4_7d: probMmi4,
      rateRatio,
      levelLabel: getShakingLevelLabel(probMmi3),
    };
  });
}

function toHorizon(expectedCount: number): OefHorizonForecast {
  const exp = Math.max(1e-6, Number.isFinite(expectedCount) ? expectedCount : 1e-6);
  const probPct = Number(
    Math.min(99.9, Math.max(0.01, (1 - Math.exp(-exp)) * 100)).toFixed(2)
  );
  return {
    probPct,
    expectedCount: Number(exp.toFixed(4)),
  };
}

/**
 * Exact TypeScript port of rate-conserved Anisotropic ETAS-i v1.2 forecast
 * with 135 real GEM NE India faults, N=50 b+, 12-node dCFS, and 0.1-deg spatial hotspots.
 * Strictly causal: only ingests events with ``timeMs < nowMs``.
 */
export function computeEtasV12Forecast(
  events: OefEventInput[],
  nowMs: number,
  trailing365: Trailing365Counts = { m3Count365d: 260, m4Count365d: 28, source: "DEFAULT_2026" }
): OefForecast {
  const p = ETAS_V1_2_PARAMS;
  const amp = Math.exp((p.betaGr - p.a) * (p.mc - p.mTrigger));
  const etaEff = Math.min(p.branchingRatio, 0.72);
  const k0Eff = (p.k0 * (etaEff / p.branchingRatio)) / Math.max(amp, 1.0);

  const grM3 = Math.exp(p.betaGr * (p.mc - 3.0));
  const grM4 = Math.exp(p.betaGr * (p.mc - 4.0));
  const grM5 = Math.exp(p.betaGr * (p.mc - 5.0));

  const ltMc = (p.muScale * p.kopiliBgFraction) / Math.max(1.0 - etaEff, 0.2);
  const ltM3 = ltMc * grM3;
  const ltM4 = ltMc * grM4;

  const nM3 = Math.max(0, trailing365.m3Count365d);
  const nM4 = Math.max(0, trailing365.m4Count365d);
  const w3 = nM3 >= 20 ? 0.75 : nM3 / (nM3 + 15.0);
  const w4 = nM4 >= 20 ? 0.75 : nM4 / (nM4 + 15.0);
  const ancM3 = Math.max(1e-6, w3 * (nM3 / 365.0) + (1.0 - w3) * ltM3);
  const ancM4 = Math.max(1e-6, w4 * (nM4 / 365.0) + (1.0 - w4) * ltM4);
  const compRatioM3 = Math.min(2.0, Math.max(0.15, ancM3 / Math.max(ltM3, 1e-6)));
  const compRatioM4 = Math.min(2.0, Math.max(0.25, ancM4 / Math.max(ltM4, 1e-6)));

  const cutoffHiMs = nowMs - 730.0 * 86_400_000;
  const cutoffLoMs = nowMs - 180.0 * 86_400_000;
  const cutoff14dMs = nowMs - 14.0 * 86_400_000;

  let trig1Mc = 0;
  let trig7Mc = 0;
  let trig30Mc = 0;

  const bgCell7dM3 = ((1.0 - etaEff) * ancM3 * 7.0) / Math.max(1, KOPILI_EVAL_CELLS.length);
  const rawV141Grid = new Float64Array(KOPILI_EVAL_CELLS.length);
  rawV141Grid.fill(bgCell7dM3);
  const cutoff365Ms = nowMs - 365.0 * 86_400_000;
  let nSh365 = 0;
  let nTot365 = 0;

  const pastEvents: OefEventInput[] = [];
  const kopiliMags14dAsc: Array<{ t: number; mw: number }> = [];
  let shallowCount14d = 0;
  let deepCount14d = 0;

  for (const ev of events) {
    if (ev.timeMs >= nowMs || !Number.isFinite(ev.lat) || !Number.isFinite(ev.lon)) {
      continue;
    }
    const { mw } = homogenizeToMw(ev.mag, ev.magType);
    if (!Number.isFinite(mw)) continue;
    pastEvents.push(ev);

    const distKm = haversineKm(ev.lat, ev.lon, KOPILI_CENTER.lat, KOPILI_CENTER.lon);
    if (ev.timeMs >= cutoff365Ms && distKm <= KOPILI_RADIUS_KM) {
      nTot365 += 1;
      if (ev.depthKm <= 35.0) nSh365 += 1;
    }
    if (ev.timeMs >= cutoff14dMs && distKm <= KOPILI_RADIUS_KM) {
      kopiliMags14dAsc.push({ t: ev.timeMs, mw });
      if (ev.depthKm <= 35.0) shallowCount14d += 1;
      else deepCount14d += 1;
    }

    const inHi = ev.timeMs >= cutoffHiMs && mw >= p.mc;
    const inLo = ev.timeMs >= cutoffLoMs && mw >= p.mTrigger && mw < p.mc;
    if (!inHi && !inLo) continue;

    const ageDays = Math.max(0, (nowMs - ev.timeMs) / 86_400_000);
    const dw = ev.depthKm <= 35.0 ? p.shallowWeightNorm : p.deepWeightNorm;
    const prodScale = dw * k0Eff * Math.exp(p.a * (mw - p.mc));

    const p1 = prodScale * temporalIntegralFromAge(ageDays, 1.0);
    const p7 = prodScale * temporalIntegralFromAge(ageDays, 7.0);
    const p30 = prodScale * temporalIntegralFromAge(ageDays, 30.0);
    if (p1 <= 1e-6 && p7 <= 1e-6 && p30 <= 1e-6) continue;

    const [ex, ey] = latLonToLocalKm(ev.lat, ev.lon);
    const strike = nearestFaultStrike(ev.lat, ev.lon, 60.0);
    let fracSum = 0;
    const hsScale = p7 * KOPILI_CELL_AREA_KM2 * grM3 * compRatioM3;
    for (let ci = 0; ci < KOPILI_EVAL_CELLS.length; ci++) {
      const cell = KOPILI_EVAL_CELLS[ci];
      // Preserve blind-winning v1.2 spatial fraction for temporal probabilities
      fracSum += spatialKernel(cell.xKm - ex, cell.yKm - ey, mw, strike);
      // Accumulate blind-verified v1.4.1 spatial kernel (S-IGPE +0.6255) for hotspots & city shaking
      if (hsScale > 1e-8) {
        const ker141 = spatialKernel(
          cell.xKm - ex,
          cell.yKm - ey,
          mw,
          strike,
          ETAS_V1_4_1_SPATIAL.dKm,
          ETAS_V1_4_1_SPATIAL.gammaSpatial,
          ETAS_V1_4_1_SPATIAL.rhoSpatial
        );
        rawV141Grid[ci] += hsScale * ker141;
      }
    }
    const frac = Math.min(1.0, fracSum * KOPILI_CELL_AREA_KM2);

    trig1Mc += p1 * frac;
    trig7Mc += p7 * frac;
    trig30Mc += p30 * frac;
  }

  kopiliMags14dAsc.sort((a, b) => a.t - b.t);
  const { bPlus } = computeBPositive(
    kopiliMags14dAsc.map((x) => x.mw),
    0.2,
    10
  );
  const bN50 = computeEventCountBPositive(pastEvents, 50, 250, 0.2, 12);
  const dcfs = computeKopiliDcfsKpa(pastEvents, nowMs, 30.0, 4.2);
  const dcfs12 = computeMultinodeDcfsKpa(pastEvents, nowMs, 60.0, 3.5, 120.0);

  const expM3_24h = (1.0 - etaEff) * ancM3 * 1.0 + trig1Mc * grM3 * compRatioM3;
  const expM3_7d = (1.0 - etaEff) * ancM3 * 7.0 + trig7Mc * grM3 * compRatioM3;
  const expM4_7d = (1.0 - etaEff) * ancM4 * 7.0 + trig7Mc * grM4 * compRatioM4;
  const baseMc30 = p.muScale * p.kopiliBgFraction * 30.0;
  const expM5_30d = (baseMc30 + trig30Mc) * grM5;

  // Normalize v1.4.1 spatial grid so total sum equals exact ETAS-i v1.2 m3_7d expected count
  let rawSum = 0;
  for (let ci = 0; ci < rawV141Grid.length; ci++) rawSum += rawV141Grid[ci];
  const normScale = rawSum > 1e-9 ? expM3_7d / rawSum : 1.0;
  const normRates: number[] = new Array(rawV141Grid.length);
  const cellLats: number[] = new Array(rawV141Grid.length);
  const cellLons: number[] = new Array(rawV141Grid.length);
  const baseUniform = (ancM3 * 7.0) / Math.max(1, KOPILI_EVAL_CELLS.length);
  const baseRates: number[] = new Array(rawV141Grid.length);
  for (let ci = 0; ci < rawV141Grid.length; ci++) {
    normRates[ci] = rawV141Grid[ci] * normScale;
    cellLats[ci] = KOPILI_EVAL_CELLS[ci].lat;
    cellLons[ci] = KOPILI_EVAL_CELLS[ci].lon;
    baseRates[ci] = baseUniform;
  }

  let hsMean = 0;
  for (let h = 0; h < HOTSPOT_CELL_INDICES.length; h++) {
    hsMean += normRates[HOTSPOT_CELL_INDICES[h]];
  }
  hsMean = HOTSPOT_CELL_INDICES.length > 0 ? Math.max(hsMean / HOTSPOT_CELL_INDICES.length, 1e-9) : 1e-9;

  const spatialHotspots: OefSpatialHotspot[] = [];
  for (let h = 0; h < HOTSPOT_CELL_INDICES.length; h++) {
    const ci = HOTSPOT_CELL_INDICES[h];
    const rate = normRates[ci];
    const rel = rate / hsMean;
    if (rel >= 1.35) {
      const cell = KOPILI_EVAL_CELLS[ci];
      spatialHotspots.push({
        lat: cell.lat,
        lon: cell.lon,
        rate7d: Number(rate.toFixed(5)),
        relativeGain: Number(rel.toFixed(2)),
      });
    }
  }
  spatialHotspots.sort((a, b) => b.rate7d - a.rate7d);
  const topHotspots = spatialHotspots.slice(0, 28);

  const shallowFrac365 = nTot365 >= 5 ? nSh365 / nTot365 : 0.8;
  const cityShaking = computeCityShakingOutlook(
    cellLats,
    cellLons,
    normRates,
    shallowFrac365,
    p.betaGr,
    baseRates
  );

  return {
    modelVersion: "ETAS-i v1.2",
    m3_24h: toHorizon(expM3_24h),
    m3_7d: toHorizon(expM3_7d),
    m4_7d: toHorizon(expM4_7d),
    m5_30d: toHorizon(expM5_30d),
    bPositive: bN50.bPlusN50 ?? bPlus,
    bPlusN50: bN50.bPlusN50,
    bPlusSe: bN50.bPlusSe,
    deltaBPlusN: bN50.deltaBPlusN,
    bPlusSpanDays: bN50.spanDays,
    dcfsTotalKpa: dcfs.dcfsTotalKpa,
    dcfsShallowKpa: dcfs.dcfsShallowKpa,
    nLoadingEvents: dcfs.nLoadingEvents,
    peakDcfsKpa: dcfs12.peakPositiveDcfsKpa,
    peakDcfsNode: dcfs12.peakNodeName,
    peakDcfsFault: dcfs12.peakFaultSystem,
    shallowCount14d,
    deepCount14d,
    trailingM3PerDay: Number(ancM3.toFixed(4)),
    trailingM4PerWeek: Number((ancM4 * 7.0).toFixed(4)),
    spatialHotspots: topHotspots,
    cityShaking,
    updatedAtUtc: new Date(nowMs).toISOString(),
  };
}
