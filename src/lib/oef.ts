import type { OefForecast, OefHorizonForecast } from "@/lib/telemetry-types";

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

export const KOPILI_CENTER = { lat: 25.75, lon: 92.25 } as const;
export const KOPILI_RADIUS_KM = 250.0;
const EARTH_RADIUS_KM = 6371.0;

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

// Primary NE India GEM active fault traces (matches TECTRA catalog.py fallback)
const PRIMARY_FAULTS: Record<string, Array<[number, number]>> = {
  Kopili_Fault: [
    [26.8, 91.5],
    [26.2, 91.95],
    [25.75, 92.25],
    [25.1, 92.75],
    [24.5, 93.2],
  ],
  Dauki_Thrust: [
    [25.18, 89.8],
    [25.16, 91.0],
    [25.14, 92.1],
    [25.12, 93.0],
  ],
  Oldham_Fault: [
    [26.05, 90.55],
    [25.92, 90.95],
    [25.78, 91.35],
  ],
  Naga_Disang_Thrust: [
    [25.5, 93.6],
    [26.15, 94.25],
    [26.8, 94.9],
    [27.35, 95.6],
  ],
  Himalayan_MFT: [
    [26.85, 88.2],
    [26.95, 89.8],
    [27.1, 91.5],
    [27.35, 93.2],
    [27.7, 95.1],
  ],
};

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
  centerLat = KOPILI_CENTER.lat,
  centerLon = KOPILI_CENTER.lon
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

const FAULT_SEGMENTS: FaultSegment[] = (() => {
  const out: FaultSegment[] = [];
  for (const trace of Object.values(PRIMARY_FAULTS)) {
    for (let i = 0; i < trace.length - 1; i++) {
      const [lat1, lon1] = trace[i];
      const [lat2, lon2] = trace[i + 1];
      const [xKm, yKm] = latLonToLocalKm(0.5 * (lat1 + lat2), 0.5 * (lon1 + lon2));
      out.push({ xKm, yKm, strikeDeg: segmentStrikeDeg(lat1, lon1, lat2, lon2) });
    }
  }
  return out;
})();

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

const KOPILI_EVAL_CELLS: Array<{ xKm: number; yKm: number }> = (() => {
  const cells: Array<{ xKm: number; yKm: number }> = [];
  for (let lat = 23.5; lat <= 28.001; lat += KOPILI_GRID_STEP) {
    for (let lon = 90.0; lon <= 94.501; lon += KOPILI_GRID_STEP) {
      if (haversineKm(lat, lon, KOPILI_CENTER.lat, KOPILI_CENTER.lon) <= KOPILI_RADIUS_KM) {
        const [xKm, yKm] = latLonToLocalKm(lat, lon);
        cells.push({ xKm, yKm });
      }
    }
  }
  return cells;
})();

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
  receiverDepthKm = 15.0,
  receiverStrikeDeg = 148.0,
  receiverDipDeg = 75.0,
  receiverRakeDeg = 170.0,
  muPrime = 0.4,
  nu = 0.25
): number {
  const rx = -srcDxKm * 1000.0;
  const ry = -srcDyKm * 1000.0;
  const rz = -(receiverDepthKm - srcDepthKm) * 1000.0;

  const m0 = Math.pow(10, 1.5 * mw + 9.05);
  const lengthKm = Math.min(85.0, Math.max(1.5, Math.pow(10, -2.44 + 0.59 * mw)));
  const softenM = 0.5 * lengthKm * 1000.0;

  const r2 = rx * rx + ry * ry + rz * rz + softenM * softenM;
  const r = Math.sqrt(Math.max(r2, 1.0));
  const r3 = r * r2;
  const g: [number, number, number] = [rx / r, ry / r, rz / r];

  const src = faultVectors(srcStrikeDeg, receiverDipDeg, receiverRakeDeg);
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
  strikeDeg: number | null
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
    Math.max(p.dKm, 0.2) *
    Math.pow(10, p.gammaSpatial * Math.max(mParent - p.mc, 0));
  const ell2 = ell * ell;
  return (
    (p.rhoSpatial / (Math.PI * ell2)) *
    Math.pow(1 + rEll2 / ell2, -(1 + p.rhoSpatial))
  );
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
 * Exact TypeScript port of rate-conserved Anisotropic ETAS-i v1.2 forecast.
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

  const kopiliMags14dAsc: Array<{ t: number; mw: number }> = [];
  let shallowCount14d = 0;
  let deepCount14d = 0;

  for (const ev of events) {
    if (ev.timeMs >= nowMs || !Number.isFinite(ev.lat) || !Number.isFinite(ev.lon)) {
      continue;
    }
    const { mw } = homogenizeToMw(ev.mag, ev.magType);
    if (!Number.isFinite(mw)) continue;

    const distKm = haversineKm(ev.lat, ev.lon, KOPILI_CENTER.lat, KOPILI_CENTER.lon);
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
    for (const cell of KOPILI_EVAL_CELLS) {
      fracSum += spatialKernel(cell.xKm - ex, cell.yKm - ey, mw, strike);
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
  const dcfs = computeKopiliDcfsKpa(events, nowMs, 30.0, 4.2);

  const expM3_24h = (1.0 - etaEff) * ancM3 * 1.0 + trig1Mc * grM3 * compRatioM3;
  const expM3_7d = (1.0 - etaEff) * ancM3 * 7.0 + trig7Mc * grM3 * compRatioM3;
  const expM4_7d = (1.0 - etaEff) * ancM4 * 7.0 + trig7Mc * grM4 * compRatioM4;
  const baseMc30 = p.muScale * p.kopiliBgFraction * 30.0;
  const expM5_30d = (baseMc30 + trig30Mc) * grM5;

  return {
    modelVersion: "ETAS-i v1.2",
    m3_24h: toHorizon(expM3_24h),
    m3_7d: toHorizon(expM3_7d),
    m4_7d: toHorizon(expM4_7d),
    m5_30d: toHorizon(expM5_30d),
    bPositive: bPlus,
    dcfsTotalKpa: dcfs.dcfsTotalKpa,
    dcfsShallowKpa: dcfs.dcfsShallowKpa,
    nLoadingEvents: dcfs.nLoadingEvents,
    shallowCount14d,
    deepCount14d,
    trailingM3PerDay: Number(ancM3.toFixed(4)),
    trailingM4PerWeek: Number((ancM4 * 7.0).toFixed(4)),
    updatedAtUtc: new Date(nowMs).toISOString(),
  };
}
