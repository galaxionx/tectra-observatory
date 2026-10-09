// src/app/api/webhook/route.ts
import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const TMP_CACHE_PATH = path.join("/tmp", "latest_prediction.json");
const STATIC_SEED_PATH = path.join(process.cwd(), "src", "data", "latest_prediction.json");

let memoryCache: any = null;

// Normalizer to guarantee compatibility between old seed and live Kaggle payloads
function normalizeTelemetry(raw: any) {
  if (!raw) return null;

  // 1. Normalize multiEngine (convert object map to array if necessary)
  let multiEngine = raw.multiEngine;
  if (multiEngine && !Array.isArray(multiEngine) && typeof multiEngine === "object") {
    multiEngine = [
      {
        engine: "NISAR L-Band (V5)",
        probability: multiEngine.nisarV5?.probability ?? raw.macroProbability ?? 13.2,
        horizonDays: multiEngine.nisarV5?.horizonDays ?? raw.ttf ?? 69.8,
        status: multiEngine.nisarV5?.status ?? raw.status ?? "NORMAL",
      },
      {
        engine: "Sentinel-1 C-Band (V4)",
        probability: multiEngine.sentinelV4?.probability ?? 1.3,
        horizonDays: multiEngine.sentinelV4?.horizonDays ?? 71.3,
        status: multiEngine.sentinelV4?.status ?? "NORMAL",
      },
    ];
  }

  // 2. Normalize map assets (support both root heatmapUrl and nested mapAssets)
  const displacementHeatmap =
    raw.mapAssets?.displacementHeatmap || raw.heatmapUrl || null;
  const sarAmplitude = raw.mapAssets?.sarAmplitude || null;

  return {
    lat: raw.lat ?? 25.75,
    lng: raw.lng ?? 92.25,
    macroProbability: raw.macroProbability ?? 13.2,
    ttf: raw.ttf ?? 69.8,
    timestamp: raw.timestamp ?? "2026-10-09 12:00 PM IST",
    engine: raw.engine ?? "TECTRA Chained Consensus Suite",
    granule: raw.granule ?? "NISAR_GEODETIC_BASELINE_SYNCHRONIZED",
    status: raw.status ?? "NORMAL",
    metrics: {
      maxSlipMm: raw.metrics?.maxSlipMm ?? 0.71,
      scarpDelayMm: raw.metrics?.scarpDelayMm ?? 38.0,
      sceneNoiseMm: raw.metrics?.sceneNoiseMm ?? 12.0,
      confidence: raw.metrics?.confidence ?? 94.2,
      temporalCreepMm: raw.metrics?.temporalCreepMm ?? 0.65,
    },
    sensorAttribution: {
      nisarLband: raw.sensorAttribution?.nisarLband ?? 94.2,
      sentinelCband: raw.sensorAttribution?.sentinelCband ?? 1.1,
      temporalHead: raw.sensorAttribution?.temporalHead ?? 4.7,
    },
    heatmapUrl: displacementHeatmap,
    mapAssets: {
      displacementHeatmap,
      sarAmplitude,
    },
    multiEngine: multiEngine || [],
  };
}

const DEFAULT_PAYLOAD = normalizeTelemetry({
  lat: 25.75,
  lng: 92.25,
  macroProbability: 13.2,
  ttf: 69.8,
  timestamp: "2026-10-09 12:00 PM IST",
  engine: "TECTRA Chained Consensus Suite",
  granule: "NISAR_GEODETIC_BASELINE_SYNCHRONIZED",
  status: "NORMAL",
});

function readPersistedData() {
  if (memoryCache) return memoryCache;

  // Read from /tmp if available
  try {
    if (fs.existsSync(TMP_CACHE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(TMP_CACHE_PATH, "utf-8"));
      memoryCache = normalizeTelemetry(raw);
      return memoryCache;
    }
  } catch (err) {}

  // Fallback to static seed
  try {
    if (fs.existsSync(STATIC_SEED_PATH)) {
      const raw = JSON.parse(fs.readFileSync(STATIC_SEED_PATH, "utf-8"));
      return normalizeTelemetry(raw);
    }
  } catch (err) {}

  return DEFAULT_PAYLOAD;
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const expectedSecret = process.env.WEBHOOK_SECRET || "tectra_dev_key";

    if (!authHeader || authHeader !== `Bearer ${expectedSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await req.json();
    const normalized = normalizeTelemetry(payload);

    memoryCache = normalized;

    try {
      fs.writeFileSync(TMP_CACHE_PATH, JSON.stringify(normalized, null, 2), "utf-8");
    } catch (writeErr) {
      console.warn("[TECTRA Webhook] Could not write to /tmp, retained in memory:", writeErr);
    }

    return NextResponse.json({ success: true, message: "Telemetry ingested" });
  } catch (error) {
    return NextResponse.json(
      { error: "Internal Server Error", details: String(error) },
      { status: 500 }
    );
  }
}

export async function GET() {
  const data = readPersistedData();
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "no-store, max-age=0, must-revalidate",
    },
  });
}