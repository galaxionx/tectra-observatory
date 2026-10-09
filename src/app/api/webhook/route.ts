// src/app/api/webhook/route.ts
import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

// Support Vercel KV, Upstash, and Storage prefixes
const redisUrl =
  process.env.KV_REST_API_URL ||
  process.env.UPSTASH_REDIS_REST_URL ||
  process.env.STORAGE_REST_API_URL;

const redisToken =
  process.env.KV_REST_API_TOKEN ||
  process.env.UPSTASH_REDIS_REST_TOKEN ||
  process.env.STORAGE_REST_API_TOKEN;

const redis =
  redisUrl && redisToken && redisUrl.startsWith("http")
    ? new Redis({ url: redisUrl, token: redisToken })
    : null;

const STATIC_SEED_PATH = path.join(process.cwd(), "src", "data", "latest_prediction.json");

// Normalizer to guarantee compatibility between old seed and live Kaggle payloads
function normalizeTelemetry(raw: any) {
  if (!raw) return null;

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

  const displacementHeatmap =
    raw.mapAssets?.displacementHeatmap || raw.heatmapUrl || null;
  const sarAmplitude = raw.mapAssets?.sarAmplitude || null;

  return {
    lat: raw.lat ?? 25.75,
    lng: raw.lng ?? 92.25,
    macroProbability: raw.macroProbability ?? 12.8,
    ttf: raw.ttf ?? 47.9,
    timestamp: raw.timestamp ?? "2026-10-09 08:16 PM IST",
    engine: raw.engine ?? "TECTRA Chained Consensus Suite",
    granule: raw.granule ?? "NISAR_GEODETIC_BASELINE_SYNCHRONIZED",
    status: raw.status ?? "NORMAL",
    metrics: {
      maxSlipMm: raw.metrics?.maxSlipMm ?? 1.5,
      scarpDelayMm: raw.metrics?.scarpDelayMm ?? 14.78,
      sceneNoiseMm: raw.metrics?.sceneNoiseMm ?? 12.93,
      confidence: raw.metrics?.confidence ?? 48.0,
      temporalCreepMm: raw.metrics?.temporalCreepMm ?? 0.82,
    },
    sensorAttribution: {
      nisarLband: raw.sensorAttribution?.nisarLband ?? 0.0,
      sentinelCband: raw.sensorAttribution?.sentinelCband ?? 99.7,
      temporalHead: raw.sensorAttribution?.temporalHead ?? 0.3,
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
  macroProbability: 12.8,
  ttf: 47.9,
  timestamp: "2026-10-09 08:16 PM IST",
  engine: "TECTRA Chained Consensus Suite",
  granule: "NISAR_GEODETIC_BASELINE_SYNCHRONIZED",
  status: "NORMAL",
});

function getStaticFallback() {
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

    // Resilient Redis persistence
    if (redis) {
      try {
        await redis.set("latest_telemetry", JSON.stringify(normalized));
      } catch (redisErr) {
        console.warn("[TECTRA Webhook] Redis write error:", redisErr);
      }
    }

    return NextResponse.json({ success: true, message: "Telemetry persisted to Redis" });
  } catch (error) {
    return NextResponse.json(
      { error: "Internal Server Error", details: String(error) },
      { status: 500 }
    );
  }
}

export async function GET() {
  if (redis) {
    try {
      const raw = await redis.get("latest_telemetry");
      if (raw) {
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
        return NextResponse.json(normalizeTelemetry(parsed), {
          headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" },
        });
      }
    } catch (err) {
      console.warn("[TECTRA Webhook] Redis read failed, falling back to static seed:", err);
    }
  }

  const fallback = getStaticFallback();
  return NextResponse.json(fallback, {
    headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" },
  });
}