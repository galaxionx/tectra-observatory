import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { redis, SEISMICITY_KEY, TELEMETRY_KEY } from "@/lib/redis";
import { readTelemetryHistory, readVerificationStats } from "@/lib/oef-ledger";
import {
  clampProbability,
  deriveHazardStatus,
  type HazardStatus,
  type MultiEngineEntry,
  type OefForecast,
  type RegionalSeismicity,
  type SeismicEvent,
  type SensorHealth,
  type TelemetryPayload,
} from "@/lib/telemetry-types";

export const dynamic = "force-dynamic";

const STATIC_SEED_PATH = path.join(
  process.cwd(),
  "src",
  "data",
  "latest_prediction.json"
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toFiniteNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = parseFloat(value.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function toStringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function normalizeHazardStatus(
  rawStatus: unknown,
  fallbackProb: number
): HazardStatus {
  if (typeof rawStatus === "string") {
    const upper = rawStatus.toUpperCase();
    if (upper === "CRITICAL" || upper === "ADVISORY" || upper === "NORMAL") {
      return upper;
    }
  }
  return deriveHazardStatus(fallbackProb);
}

function normalizeSeismicEvent(raw: unknown): SeismicEvent | null {
  if (!isRecord(raw)) return null;
  const mag = toFiniteNumber(raw.mag);
  const depthKm = toFiniteNumber(raw.depthKm);
  const distKm = toFiniteNumber(raw.distKm);
  const place = toStringOrNull(raw.place);
  const source = toStringOrNull(raw.source);
  const timeUtc = toStringOrNull(raw.timeUtc);
  const lat = toFiniteNumber(raw.lat);
  const lon = toFiniteNumber(raw.lon);
  if (
    mag === undefined ||
    depthKm === undefined ||
    distKm === undefined ||
    !place ||
    !source ||
    !timeUtc
  ) {
    return null;
  }
  return {
    mag,
    depthKm,
    distKm,
    place,
    source,
    timeUtc,
    ...(lat !== undefined ? { lat } : {}),
    ...(lon !== undefined ? { lon } : {}),
  };
}

function normalizeOefForecast(raw: unknown): OefForecast | undefined {
  if (!isRecord(raw)) return undefined;
  const normH = (h: unknown) => {
    if (!isRecord(h)) return null;
    const probPct = toFiniteNumber(h.probPct);
    const expectedCount = toFiniteNumber(h.expectedCount);
    if (probPct === undefined || expectedCount === undefined) return null;
    return { probPct, expectedCount };
  };
  const m3_24h = normH(raw.m3_24h);
  const m3_7d = normH(raw.m3_7d);
  const m4_7d = normH(raw.m4_7d);
  const m5_30d = normH(raw.m5_30d);
  if (!m3_24h || !m3_7d || !m4_7d || !m5_30d) return undefined;
  const bPosRaw = raw.bPositive === null ? null : toFiniteNumber(raw.bPositive);
  const bN50Raw = raw.bPlusN50 === null ? null : toFiniteNumber(raw.bPlusN50);
  const bSeRaw = raw.bPlusSe === null ? null : toFiniteNumber(raw.bPlusSe);
  const deltaBRaw = raw.deltaBPlusN === null ? null : toFiniteNumber(raw.deltaBPlusN);
  const spanRaw = raw.bPlusSpanDays === null ? null : toFiniteNumber(raw.bPlusSpanDays);
  const peakDcfsKpa = toFiniteNumber(raw.peakDcfsKpa);
  const peakDcfsNode = toStringOrNull(raw.peakDcfsNode);
  const peakDcfsFault = toStringOrNull(raw.peakDcfsFault);

  const spatialHotspots = Array.isArray(raw.spatialHotspots)
    ? raw.spatialHotspots
        .map((cell) => {
          if (!isRecord(cell)) return null;
          const lat = toFiniteNumber(cell.lat);
          const lon = toFiniteNumber(cell.lon);
          const rate7d = toFiniteNumber(cell.rate7d);
          const relativeGain = toFiniteNumber(cell.relativeGain);
          if (
            lat === undefined ||
            lon === undefined ||
            rate7d === undefined ||
            relativeGain === undefined
          ) {
            return null;
          }
          return { lat, lon, rate7d, relativeGain };
        })
        .filter((c): c is NonNullable<typeof c> => c !== null)
        .slice(0, 28)
    : undefined;

  const cityShaking = Array.isArray(raw.cityShaking)
    ? raw.cityShaking
        .map((c) => {
          if (!isRecord(c)) return null;
          const id = toStringOrNull(c.id);
          const name = toStringOrNull(c.name);
          const lat = toFiniteNumber(c.lat);
          const lon = toFiniteNumber(c.lon);
          const siteClass = toStringOrNull(c.siteClass);
          const siteLabel = toStringOrNull(c.siteLabel);
          const probMmi3_7d = toFiniteNumber(c.probMmi3_7d);
          const probMmi4_7d = toFiniteNumber(c.probMmi4_7d);
          const rateRatio = toFiniteNumber(c.rateRatio);
          const levelLabel = toStringOrNull(c.levelLabel);
          if (
            !id || !name || lat === undefined || lon === undefined ||
            !siteClass || !siteLabel || probMmi3_7d === undefined ||
            probMmi4_7d === undefined || rateRatio === undefined || !levelLabel
          ) {
            return null;
          }
          return { id, name, lat, lon, siteClass, siteLabel, probMmi3_7d, probMmi4_7d, rateRatio, levelLabel };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .slice(0, 8)
    : undefined;

  return {
    modelVersion: toStringOrNull(raw.modelVersion) ?? "ETAS-i v1.2",
    m3_24h,
    m3_7d,
    m4_7d,
    m5_30d,
    bPositive: bPosRaw === undefined ? null : bPosRaw,
    ...(bN50Raw !== undefined ? { bPlusN50: bN50Raw } : {}),
    ...(bSeRaw !== undefined ? { bPlusSe: bSeRaw } : {}),
    ...(deltaBRaw !== undefined ? { deltaBPlusN: deltaBRaw } : {}),
    ...(spanRaw !== undefined ? { bPlusSpanDays: spanRaw } : {}),
    dcfsTotalKpa: toFiniteNumber(raw.dcfsTotalKpa) ?? 0,
    dcfsShallowKpa: toFiniteNumber(raw.dcfsShallowKpa) ?? 0,
    nLoadingEvents: toFiniteNumber(raw.nLoadingEvents) ?? 0,
    ...(peakDcfsKpa !== undefined ? { peakDcfsKpa } : {}),
    ...(peakDcfsNode ? { peakDcfsNode } : {}),
    ...(peakDcfsFault ? { peakDcfsFault } : {}),
    shallowCount14d: toFiniteNumber(raw.shallowCount14d) ?? 0,
    deepCount14d: toFiniteNumber(raw.deepCount14d) ?? 0,
    trailingM3PerDay: toFiniteNumber(raw.trailingM3PerDay) ?? 0,
    trailingM4PerWeek: toFiniteNumber(raw.trailingM4PerWeek) ?? 0,
    ...(spatialHotspots && spatialHotspots.length > 0 ? { spatialHotspots } : {}),
    ...(cityShaking && cityShaking.length > 0 ? { cityShaking } : {}),
    updatedAtUtc: toStringOrNull(raw.updatedAtUtc) ?? new Date().toISOString(),
  };
}

function normalizeRegionalSeismicity(raw: unknown): RegionalSeismicity | null {
  if (!isRecord(raw)) return null;

  const sources = Array.isArray(raw.sources)
    ? raw.sources.filter((s): s is string => typeof s === "string" && s.length > 0)
    : [];

  const recentEvents = Array.isArray(raw.recentEvents)
    ? raw.recentEvents
        .map(normalizeSeismicEvent)
        .filter((ev): ev is SeismicEvent => ev !== null)
    : [];

  const bValueRaw = raw.bValue === null ? null : toFiniteNumber(raw.bValue);
  const benioffV6 = toFiniteNumber(raw.benioffV6);
  const oefForecast = normalizeOefForecast(raw.oefForecast);

  return {
    sources: sources.length > 0 ? sources : ["UNKNOWN"],
    events14d: toFiniteNumber(raw.events14d) ?? 0,
    events48h: toFiniteNumber(raw.events48h) ?? 0,
    nearKopili100km: toFiniteNumber(raw.nearKopili100km) ?? 0,
    maxMag14d: toFiniteNumber(raw.maxMag14d) ?? 0,
    bValue: bValueRaw === undefined ? null : bValueRaw,
    benioffStrainIndex: toFiniteNumber(raw.benioffStrainIndex) ?? 0,
    ...(benioffV6 !== undefined ? { benioffV6 } : {}),
    stressModifierPct: toFiniteNumber(raw.stressModifierPct) ?? 0,
    latestEvent:
      toStringOrNull(raw.latestEvent) ?? "No recent seismic event reported",
    recentEvents,
    ...(oefForecast ? { oefForecast } : {}),
    fetchedAt: toStringOrNull(raw.fetchedAt) ?? undefined,
    cacheHit: typeof raw.cacheHit === "boolean" ? raw.cacheHit : undefined,
    stale: typeof raw.stale === "boolean" ? raw.stale : undefined,
  };
}

function normalizeMultiEngine(
  rawMulti: unknown,
  macroProbability: number,
  ttf: number,
  status: HazardStatus
): MultiEngineEntry[] {
  if (Array.isArray(rawMulti)) {
    const entries: MultiEngineEntry[] = [];
    for (const item of rawMulti) {
      if (!isRecord(item)) continue;
      const engine = toStringOrNull(item.engine) ?? "Unknown Engine";
      const probability = toFiniteNumber(item.probability) ?? 0;
      const horizonDays = toFiniteNumber(item.horizonDays);
      const entryStatus =
        toStringOrNull(item.status)?.toUpperCase() ??
        deriveHazardStatus(probability);

      entries.push({
        engine,
        probability,
        status: entryStatus,
        ...(horizonDays !== undefined ? { horizonDays } : {}),
      });
    }
    return entries;
  }

  if (isRecord(rawMulti)) {
    const nisarV6 = isRecord(rawMulti.nisarV6)
      ? rawMulti.nisarV6
      : isRecord(rawMulti.nisarV5)
      ? rawMulti.nisarV5
      : {};
    const sentinelV4 = isRecord(rawMulti.sentinelV4) ? rawMulti.sentinelV4 : {};
    const nisarProb = toFiniteNumber(nisarV6.probability) ?? macroProbability;
    const sentinelProb = toFiniteNumber(sentinelV4.probability) ?? 1.3;

    return [
      {
        engine: "TECTRA Consensus Suite (Meta v2)",
        probability: macroProbability,
        status,
        horizonDays: ttf,
      },
      {
        engine: "NISAR L-Band (V6)",
        probability: nisarProb,
        horizonDays: toFiniteNumber(nisarV6.horizonDays) ?? ttf,
        status:
          toStringOrNull(nisarV6.status)?.toUpperCase() ??
          deriveHazardStatus(nisarProb),
      },
      {
        engine: "Sentinel-1 C-Band (V4)",
        probability: sentinelProb,
        horizonDays: toFiniteNumber(sentinelV4.horizonDays) ?? 71.3,
        status:
          toStringOrNull(sentinelV4.status)?.toUpperCase() ??
          deriveHazardStatus(sentinelProb),
      },
      {
        engine: "Temporal Sequence (GRU v4)",
        probability: 1.4,
        status: deriveHazardStatus(1.4),
      },
    ];
  }

  return [
    {
      engine: "TECTRA Consensus Suite (Meta v2)",
      probability: macroProbability,
      status,
      horizonDays: ttf,
    },
  ];
}

function normalizeSensorHealth(
  rawHealth: unknown,
  granule: string
): SensorHealth {
  if (isRecord(rawHealth)) {
    return {
      nisarLive: Boolean(rawHealth.nisarLive),
      sentinelLive: Boolean(rawHealth.sentinelLive),
      nisarGranule: toStringOrNull(rawHealth.nisarGranule),
      sentinelGranule: toStringOrNull(rawHealth.sentinelGranule),
    };
  }

  const looksLikeRealNisar =
    granule.startsWith("NISAR_L2_") &&
    !granule.includes("SYNTHETIC") &&
    !granule.includes("BASELINE");

  return {
    nisarLive: looksLikeRealNisar,
    sentinelLive: false,
    nisarGranule: looksLikeRealNisar ? granule : null,
    sentinelGranule: null,
  };
}

function normalizeTelemetry(raw: unknown): TelemetryPayload | null {
  if (!isRecord(raw)) return null;

  const metricsRec = isRecord(raw.metrics) ? raw.metrics : {};
  const attrRec = isRecord(raw.sensorAttribution) ? raw.sensorAttribution : {};
  const mapAssetsRec = isRecord(raw.mapAssets) ? raw.mapAssets : {};

  const regionalSeismicity = normalizeRegionalSeismicity(
    raw.regionalSeismicity
  );
  const oefForecast =
    normalizeOefForecast(raw.oefForecast) ??
    regionalSeismicity?.oefForecast ??
    null;

  const seismicStressModifierPct =
    toFiniteNumber(metricsRec.seismicStressModifierPct) ??
    regionalSeismicity?.stressModifierPct ??
    7.74;

  const macroProbability = toFiniteNumber(raw.macroProbability) ?? 10.19;
  const orbitalProbability =
    toFiniteNumber(raw.orbitalProbability) ??
    Math.max(0.1, Number((macroProbability - seismicStressModifierPct).toFixed(2)));

  const ttf = toFiniteNumber(raw.ttf) ?? 86.2;
  const granule =
    toStringOrNull(raw.granule) ?? "NISAR_GEODETIC_BASELINE_SYNCHRONIZED";
  const status = normalizeHazardStatus(raw.status, macroProbability);

  const displacementHeatmap =
    toStringOrNull(mapAssetsRec.displacementHeatmap) ??
    toStringOrNull(raw.heatmapUrl);
  const sarAmplitude = toStringOrNull(mapAssetsRec.sarAmplitude);

  return {
    lat: toFiniteNumber(raw.lat) ?? 25.75,
    lng: toFiniteNumber(raw.lng) ?? 92.25,
    macroProbability,
    orbitalProbability,
    ttf,
    timestamp: toStringOrNull(raw.timestamp) ?? "2026-12-29 01:30 AM IST",
    engine:
      toStringOrNull(raw.engine) ??
      "TECTRA v2.2 Multi-Timescale Consensus Suite (V6)",
    granule,
    status,
    metrics: {
      maxSlipMm: toFiniteNumber(metricsRec.maxSlipMm) ?? 0.09,
      scarpDelayMm: toFiniteNumber(metricsRec.scarpDelayMm) ?? 25.86,
      sceneNoiseMm: toFiniteNumber(metricsRec.sceneNoiseMm) ?? 14.2,
      confidence: toFiniteNumber(metricsRec.confidence) ?? 82.2,
      temporalCreepMm: toFiniteNumber(metricsRec.temporalCreepMm) ?? 1.44,
      seismicStressModifierPct,
    },
    sensorHealth: normalizeSensorHealth(raw.sensorHealth, granule),
    sensorAttribution: {
      nisarLband: toFiniteNumber(attrRec.nisarLband) ?? 28.4,
      sentinelCband: toFiniteNumber(attrRec.sentinelCband) ?? 27.2,
      temporalHead: toFiniteNumber(attrRec.temporalHead) ?? 44.4,
    },
    regionalSeismicity,
    oefForecast,
    heatmapUrl: displacementHeatmap,
    mapAssets: {
      displacementHeatmap,
      sarAmplitude,
    },
    multiEngine: normalizeMultiEngine(
      raw.multiEngine,
      macroProbability,
      ttf,
      status
    ),
  };
}

const DEFAULT_PAYLOAD: TelemetryPayload = normalizeTelemetry({
  lat: 25.75,
  lng: 92.25,
  macroProbability: 10.19,
  orbitalProbability: 2.45,
  ttf: 86.2,
  timestamp: "2026-12-29 01:30 AM IST",
  engine: "TECTRA v2.2 Multi-Timescale Consensus Suite (V6)",
  granule: "NISAR_GEODETIC_BASELINE_SYNCHRONIZED",
  status: "NORMAL",
  metrics: {
    maxSlipMm: 0.09,
    scarpDelayMm: 25.86,
    sceneNoiseMm: 14.2,
    confidence: 82.2,
    temporalCreepMm: 1.44,
    seismicStressModifierPct: 7.74,
  },
  sensorHealth: {
    nisarLive: true,
    sentinelLive: true,
    nisarGranule: null,
    sentinelGranule: null,
  },
  sensorAttribution: {
    nisarLband: 28.4,
    sentinelCband: 27.2,
    temporalHead: 44.4,
  },
  regionalSeismicity: null,
  mapAssets: {
    displacementHeatmap: null,
    sarAmplitude: null,
  },
  multiEngine: [
    {
      engine: "TECTRA Consensus Suite (Meta v2)",
      probability: 10.19,
      status: "NORMAL",
      horizonDays: 86.2,
    },
    {
      engine: "NISAR L-Band (V6)",
      probability: 3.08,
      status: "NORMAL",
      horizonDays: 87.8,
    },
    {
      engine: "Sentinel-1 C-Band (V4)",
      probability: 1.3,
      status: "NORMAL",
      horizonDays: 84.5,
    },
    {
      engine: "Temporal Sequence (GRU v4)",
      probability: 2.1,
      status: "NORMAL",
    },
  ],
}) as TelemetryPayload;

function getStaticFallback(): TelemetryPayload {
  try {
    if (fs.existsSync(STATIC_SEED_PATH)) {
      const parsed: unknown = JSON.parse(
        fs.readFileSync(STATIC_SEED_PATH, "utf-8")
      );
      return normalizeTelemetry(parsed) ?? DEFAULT_PAYLOAD;
    }
  } catch (err) {
    console.warn("[TECTRA Webhook] Static seed load failed:", err);
  }
  return DEFAULT_PAYLOAD;
}

function mergeFreshSeismicity(
  telemetry: TelemetryPayload,
  pulse: RegionalSeismicity | null
): TelemetryPayload {
  if (!pulse || pulse.sources.length === 0 || pulse.sources[0] === "NONE") {
    return telemetry;
  }

  const telemetryFetchedMs = telemetry.regionalSeismicity?.fetchedAt
    ? Date.parse(telemetry.regionalSeismicity.fetchedAt)
    : 0;
  const pulseFetchedMs = pulse.fetchedAt ? Date.parse(pulse.fetchedAt) : 0;

  if (
    telemetry.regionalSeismicity &&
    Number.isFinite(telemetryFetchedMs) &&
    Number.isFinite(pulseFetchedMs) &&
    telemetryFetchedMs > pulseFetchedMs
  ) {
    return telemetry;
  }

  const stressMod = pulse.stressModifierPct;
  const unifiedProb = clampProbability(telemetry.orbitalProbability + stressMod);
  const unifiedStatus = deriveHazardStatus(unifiedProb);

  const updatedMultiEngine = telemetry.multiEngine.map((entry, idx) =>
    idx === 0 && entry.engine.toLowerCase().includes("consensus")
      ? { ...entry, probability: unifiedProb, status: unifiedStatus }
      : entry
  );

  const mergedSeismicity: RegionalSeismicity = {
    ...pulse,
    ...(pulse.benioffV6 === undefined &&
    telemetry.regionalSeismicity?.benioffV6 !== undefined
      ? { benioffV6: telemetry.regionalSeismicity.benioffV6 }
      : {}),
    ...(pulse.oefForecast === undefined &&
    telemetry.regionalSeismicity?.oefForecast !== undefined
      ? { oefForecast: telemetry.regionalSeismicity.oefForecast }
      : {}),
  };

  return {
    ...telemetry,
    macroProbability: unifiedProb,
    status: unifiedStatus,
    metrics: {
      ...telemetry.metrics,
      seismicStressModifierPct: stressMod,
    },
    regionalSeismicity: mergedSeismicity,
    oefForecast: mergedSeismicity.oefForecast ?? telemetry.oefForecast ?? null,
    multiEngine: updatedMultiEngine,
  };
}

export async function POST(req: NextRequest) {
  try {
    const configuredSecret = process.env.WEBHOOK_SECRET;
    if (!configuredSecret) {
      return NextResponse.json(
        { error: "WEBHOOK_SECRET is not configured" },
        { status: 500 }
      );
    }

    const authHeader = req.headers.get("authorization");

    if (!authHeader || authHeader !== `Bearer ${configuredSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!redis) {
      return NextResponse.json(
        { error: "Redis storage not configured" },
        { status: 503 }
      );
    }

    const rawBody: unknown = await req.json();
    const normalized = normalizeTelemetry(rawBody);
    if (!normalized) {
      return NextResponse.json(
        { error: "Invalid telemetry payload" },
        { status: 400 }
      );
    }

    try {
      await redis.set(TELEMETRY_KEY, JSON.stringify(normalized));
    } catch (redisErr) {
      console.error("[TECTRA Webhook] Redis write error:", redisErr);
      return NextResponse.json(
        { error: "Redis persistence failed", details: String(redisErr) },
        { status: 500 }
      );
    }

    if (
      normalized.regionalSeismicity &&
      normalized.regionalSeismicity.sources[0] !== "NONE"
    ) {
      try {
        const seededPulse: RegionalSeismicity = {
          ...normalized.regionalSeismicity,
          fetchedAt: new Date().toISOString(),
          cacheHit: false,
          stale: false,
        };
        await redis.set(SEISMICITY_KEY, JSON.stringify(seededPulse));
      } catch (seismErr) {
        console.warn("[TECTRA Webhook] Seismic cache seed failed:", seismErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Telemetry persisted to Redis",
      macroProbability: normalized.macroProbability,
      orbitalProbability: normalized.orbitalProbability,
      status: normalized.status,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Internal Server Error", details: String(error) },
      { status: 500 }
    );
  }
}

export async function GET() {
  let base: TelemetryPayload | null = null;
  let freshSeismicity: RegionalSeismicity | null = null;
  let telemetryHistory: Awaited<ReturnType<typeof readTelemetryHistory>> = [];
  let oefVerification: Awaited<ReturnType<typeof readVerificationStats>> = null;

  if (redis) {
    try {
      const [rawTelemetry, rawSeismicity, hist, verif] = await Promise.all([
        redis.get(TELEMETRY_KEY),
        redis.get(SEISMICITY_KEY),
        readTelemetryHistory(336),
        readVerificationStats(),
      ]);

      if (rawTelemetry) {
        const parsed: unknown =
          typeof rawTelemetry === "string"
            ? JSON.parse(rawTelemetry)
            : rawTelemetry;
        base = normalizeTelemetry(parsed);
      }

      if (rawSeismicity) {
        const parsedPulse: unknown =
          typeof rawSeismicity === "string"
            ? JSON.parse(rawSeismicity)
            : rawSeismicity;
        freshSeismicity = normalizeRegionalSeismicity(parsedPulse);
      }
      telemetryHistory = hist;
      oefVerification = verif;
    } catch (err) {
      console.warn(
        "[TECTRA Webhook] Redis read failed, falling back to static seed:",
        err
      );
    }
  }

  const resolved = mergeFreshSeismicity(
    base ?? getStaticFallback(),
    freshSeismicity
  );

  return NextResponse.json(
    {
      ...resolved,
      telemetryHistory,
      oefVerification,
    },
    {
      headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" },
    }
  );
}
