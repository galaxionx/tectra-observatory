import { NextRequest, NextResponse } from "next/server";
import {
  redis,
  SEISMICITY_KEY,
  SEISMICITY_LOCK_KEY,
  TELEMETRY_KEY,
} from "@/lib/redis";
import { fetchLiveRegionalSeismicity } from "@/lib/seismicity";
import { recordHistoryPoint, updateAndScoreLedger } from "@/lib/oef-ledger";
import type { RegionalSeismicity } from "@/lib/telemetry-types";

export const dynamic = "force-dynamic";

const FRESH_TTL_MS = 15 * 60 * 1000;

function parseCachedSeismicity(raw: unknown): RegionalSeismicity | null {
  if (!raw) return null;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Partial<RegionalSeismicity>;
    if (!Array.isArray(obj.sources) || !Array.isArray(obj.recentEvents)) {
      return null;
    }
    return obj as RegionalSeismicity;
  } catch {
    return null;
  }
}

function isFresh(seismicity: RegionalSeismicity | null): boolean {
  if (!seismicity?.fetchedAt) return false;
  const fetchedMs = Date.parse(seismicity.fetchedAt);
  if (!Number.isFinite(fetchedMs)) return false;
  if (seismicity.sources.length === 0 || seismicity.sources[0] === "NONE") {
    return false;
  }
  return Date.now() - fetchedMs < FRESH_TTL_MS;
}

async function readTelemetrySeismicityFallback(): Promise<RegionalSeismicity | null> {
  if (!redis) return null;
  try {
    const raw = await redis.get(TELEMETRY_KEY);
    if (!raw) return null;
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parseCachedSeismicity(
        (parsed as Record<string, unknown>).regionalSeismicity
      );
    }
  } catch (err) {
    console.warn("[TECTRA Seismicity] Fallback telemetry read failed:", err);
  }
  return null;
}

export async function GET() {
  let cached: RegionalSeismicity | null = null;

  if (redis) {
    try {
      const rawCached = await redis.get(SEISMICITY_KEY);
      cached = parseCachedSeismicity(rawCached);
    } catch (err) {
      console.warn("[TECTRA Seismicity] Redis cache read failed:", err);
    }
  }

  if (cached && isFresh(cached)) {
    return NextResponse.json(
      { ...cached, cacheHit: true, stale: false },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  }

  let lockAcquired = false;
  if (redis) {
    try {
      const lockRes = await redis.set(SEISMICITY_LOCK_KEY, "1", {
        nx: true,
        ex: 45,
      });
      lockAcquired = lockRes === "OK";
    } catch (err) {
      console.warn("[TECTRA Seismicity] Redis lock error:", err);
      // Proceed with live fetch even if lock acquisition failed
      lockAcquired = true;
    }

    if (!lockAcquired && cached) {
      return NextResponse.json(
        { ...cached, cacheHit: true, stale: true },
        {
          headers: {
            "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
          },
        }
      );
    }
  }

  try {
    const live = await fetchLiveRegionalSeismicity();

    if (live.sources.length > 0 && live.sources[0] !== "NONE") {
      if (redis) {
        try {
          await redis.set(SEISMICITY_KEY, JSON.stringify(live));
        } catch (err) {
          console.warn("[TECTRA Seismicity] Redis cache write failed:", err);
        }
        await Promise.allSettled([
          recordHistoryPoint(live, live.oefForecast),
          updateAndScoreLedger(live.oefForecast, live.recentEvents),
        ]);
      }

      return NextResponse.json(live, {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    // All upstreams failed: return stale Redis cache or telemetry seed
    if (cached) {
      return NextResponse.json(
        { ...cached, cacheHit: true, stale: true },
        {
          headers: {
            "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
          },
        }
      );
    }

    const telemetryFallback = await readTelemetrySeismicityFallback();
    if (telemetryFallback) {
      return NextResponse.json(
        { ...telemetryFallback, cacheHit: true, stale: true },
        {
          headers: {
            "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
          },
        }
      );
    }

    return NextResponse.json(live, {
      headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" },
    });
  } catch (err) {
    console.warn("[TECTRA Seismicity] Live pulse error:", err);
    if (cached) {
      return NextResponse.json(
        { ...cached, cacheHit: true, stale: true },
        {
          headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" },
        }
      );
    }
    const telemetryFallback = await readTelemetrySeismicityFallback();
    if (telemetryFallback) {
      return NextResponse.json(
        { ...telemetryFallback, cacheHit: true, stale: true },
        {
          headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" },
        }
      );
    }
    return NextResponse.json(
      {
        sources: ["NONE"],
        events14d: 0,
        events48h: 0,
        nearKopili100km: 0,
        maxMag14d: 0,
        bValue: null,
        benioffStrainIndex: 0,
        stressModifierPct: 0,
        latestEvent: "Seismic feeds temporarily unreachable",
        recentEvents: [],
        fetchedAt: new Date().toISOString(),
        cacheHit: false,
        stale: true,
      } satisfies RegionalSeismicity,
      {
        headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" },
      }
    );
  } finally {
    if (redis && lockAcquired) {
      try {
        await redis.del(SEISMICITY_LOCK_KEY);
      } catch {
        // Lock auto-expires in 45s
      }
    }
  }
}

export async function POST(req: NextRequest) {
  const configuredSecret = process.env.WEBHOOK_SECRET;
  if (!configuredSecret) {
    return NextResponse.json(
      { ok: false, error: "WEBHOOK_SECRET is not configured" },
      { status: 500 }
    );
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader || authHeader !== `Bearer ${configuredSecret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const live = await fetchLiveRegionalSeismicity();
    if (live.sources.length === 0 || live.sources[0] === "NONE") {
      return NextResponse.json(
        { ok: false, error: "All seismic upstreams unreachable" },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    let ledgerEntries: number | null = null;
    if (redis) {
      try {
        await redis.set(SEISMICITY_KEY, JSON.stringify(live));
      } catch (err) {
        console.warn("[TECTRA Seismicity] POST Redis cache write failed:", err);
      }
      const [, ledgerRes] = await Promise.allSettled([
        recordHistoryPoint(live, live.oefForecast),
        updateAndScoreLedger(live.oefForecast, live.recentEvents),
      ]);
      if (ledgerRes.status === "fulfilled" && ledgerRes.value) {
        ledgerEntries = ledgerRes.value.totalIssued;
      }
    }

    return NextResponse.json(
      {
        ok: true,
        events14d: live.events14d,
        events48h: live.events48h,
        pM3_24h: live.oefForecast?.m3_24h.probPct ?? null,
        pM4_7d: live.oefForecast?.m4_7d.probPct ?? null,
        ledgerEntries,
        updatedAtUtc: live.fetchedAt ?? new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[TECTRA Seismicity] POST pulse error:", err);
    return NextResponse.json(
      { ok: false, error: "Internal Server Error", details: String(err) },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
