import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { redis, SEISMICITY_KEY, TELEMETRY_KEY } from "@/lib/redis";
import {
  clampProbability,
  deriveHazardStatus,
  type HazardStatus,
  type MultiEngineEntry,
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
  return { mag, depthKm, distKm, place, source, timeUtc };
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

  return {
    sources: sources.length > 0 ? sources : ["UNKNOWN"],
    events14d: toFiniteNumber(raw.events14d) ?? 0,
    events48h: toFiniteNumber(raw.events48h) ?? 0,
    nearKopili100km: toFiniteNumber(raw.nearKopili100km) ?? 0,
    maxMag14d: toFiniteNumber(raw.maxMag14d) ?? 0,
    bValue: bValueRaw === undefined ? null : bValueRaw,
    benioffStrainIndex: toFiniteNumber(raw.benioffStrainIndex) ?? 0,
    stressModifierPct: toFiniteNumber(raw.stressModifierPct) ?? 0,
    latestEvent:
      toStringOrNull(raw.latestEvent) ?? "No recent seismic event reported",
    recentEvents,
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
    const nisarV5 = isRecord(rawMulti.nisarV5) ? rawMulti.nisarV5 : {};
    const sentinelV4 = isRecord(rawMulti.sentinelV4) ? rawMulti.sentinelV4 : {};
    const nisarProb = toFiniteNumber(nisarV5.probability) ?? macroProbability;
    const sentinelProb = toFiniteNumber(sentinelV4.probability) ?? 1.3;

    return [
      {
        engine: "NISAR L-Band (V5)",
        probability: nisarProb,
        horizonDays: toFiniteNumber(nisarV5.horizonDays) ?? ttf,
        status:
          toStringOrNull(nisarV5.status)?.toUpperCase() ??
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
    ];
  }

  return [
    {
      engine: "TECTRA Consensus Suite",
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

  const seismicStressModifierPct =
    toFiniteNumber(metricsRec.seismicStressModifierPct) ??
    regionalSeismicity?.stressModifierPct ??
    0;

  const macroProbability = toFiniteNumber(raw.macroProbability) ?? 12.8;
  const orbitalProbability =
    toFiniteNumber(raw.orbitalProbability) ??
    Math.max(0.1, Number((macroProbability - seismicStressModifierPct).toFixed(2)));

  const ttf = toFiniteNumber(raw.ttf) ?? 47.9;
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
    timestamp: toStringOrNull(raw.timestamp) ?? "2026-10-09 08:16 PM IST",
    engine: toStringOrNull(raw.engine) ?? "TECTRA Chained Consensus Suite",
    granule,
    status,
    metrics: {
      maxSlipMm: toFiniteNumber(metricsRec.maxSlipMm) ?? 1.5,
      scarpDelayMm: toFiniteNumber(metricsRec.scarpDelayMm) ?? 14.78,
      sceneNoiseMm: toFiniteNumber(metricsRec.sceneNoiseMm) ?? 12.93,
      confidence: toFiniteNumber(metricsRec.confidence) ?? 48.0,
      temporalCreepMm: toFiniteNumber(metricsRec.temporalCreepMm) ?? 0.82,
      seismicStressModifierPct,
    },
    sensorHealth: normalizeSensorHealth(raw.sensorHealth, granule),
    sensorAttribution: {
      nisarLband: toFiniteNumber(attrRec.nisarLband) ?? 0.0,
      sentinelCband: toFiniteNumber(attrRec.sentinelCband) ?? 99.7,
      temporalHead: toFiniteNumber(attrRec.temporalHead) ?? 0.3,
    },
    regionalSeismicity,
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
  macroProbability: 4.01,
  orbitalProbability: 4.01,
  ttf: 52.8,
  timestamp: "2026-10-08 02:19 PM IST",
  engine: "TECTRA Chained Consensus Suite",
  granule: "NISAR_GEODETIC_BASELINE_SYNCHRONIZED",
  status: "NORMAL",
  metrics: {
    maxSlipMm: 7.19,
    scarpDelayMm: 91.53,
    sceneNoiseMm: 78.86,
    confidence: 52.3,
    temporalCreepMm: 0.82,
    seismicStressModifierPct: 0,
  },
  sensorHealth: {
    nisarLive: false,
    sentinelLive: false,
    nisarGranule: null,
    sentinelGranule: null,
  },
  regionalSeismicity: null,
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

  return {
    ...telemetry,
    macroProbability: unifiedProb,
    status: unifiedStatus,
    metrics: {
      ...telemetry.metrics,
      seismicStressModifierPct: stressMod,
    },
    regionalSeismicity: pulse,
    multiEngine: updatedMultiEngine,
  };
}

export async function POST(req: NextRequest) {
  try {
    const configuredSecret = process.env.WEBHOOK_SECRET;
    if (!configuredSecret && process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Server misconfiguration: WEBHOOK_SECRET is not set" },
        { status: 500 }
      );
    }

    const expectedSecret = configuredSecret || "tectra_dev_key";
    const authHeader = req.headers.get("authorization");

    if (!authHeader || authHeader !== `Bearer ${expectedSecret}`) {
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

  if (redis) {
    try {
      const [rawTelemetry, rawSeismicity] = await Promise.all([
        redis.get(TELEMETRY_KEY),
        redis.get(SEISMICITY_KEY),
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

  return NextResponse.json(resolved, {
    headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" },
  });
}
