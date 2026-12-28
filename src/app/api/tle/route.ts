import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

export const dynamic = "force-dynamic";

const TLE_CACHE_KEY = "tectra:tle:cache";
const TLE_TTL_SEC = 12 * 3600;

export interface SatelliteTleEntry {
  id: "nisar" | "sentinel-1c" | "sentinel-1d";
  name: string;
  line1: string;
  line2: string;
}

export interface TleResponse {
  source: "CELESTRAK_LIVE" | "NOMINAL";
  fetchedAtUtc: string;
  satellites: SatelliteTleEntry[];
}

const TARGETS: Array<{ id: SatelliteTleEntry["id"]; query: string; label: string }> = [
  { id: "nisar", query: "NISAR", label: "NISAR" },
  { id: "sentinel-1c", query: "SENTINEL-1C", label: "Sentinel-1C" },
  { id: "sentinel-1d", query: "SENTINEL-1D", label: "Sentinel-1D" },
];

async function fetchOneTle(
  id: SatelliteTleEntry["id"],
  query: string,
  label: string
): Promise<SatelliteTleEntry | null> {
  const url = `https://celestrak.org/NORAD/elements/gp.php?NAME=${encodeURIComponent(query)}&FORMAT=TLE`;
  const res = await fetch(url, {
    headers: { "User-Agent": "TECTRA-Observatory/2.2 (SGP4 Orbit Tracker)" },
    next: { revalidate: TLE_TTL_SEC },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const text = await res.text();
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);
  if (lines.length < 3 || !lines[1].startsWith("1 ") || !lines[2].startsWith("2 ")) {
    return null;
  }
  return {
    id,
    name: label,
    line1: lines[1],
    line2: lines[2],
  };
}

export async function GET() {
  if (redis) {
    try {
      const raw = await redis.get(TLE_CACHE_KEY);
      if (raw) {
        const parsed = (typeof raw === "string" ? JSON.parse(raw) : raw) as TleResponse;
        if (
          parsed &&
          parsed.source === "CELESTRAK_LIVE" &&
          Array.isArray(parsed.satellites) &&
          parsed.satellites.length > 0 &&
          Date.now() - Date.parse(parsed.fetchedAtUtc) < TLE_TTL_SEC * 1000
        ) {
          return NextResponse.json(parsed, {
            headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200" },
          });
        }
      }
    } catch (err) {
      console.warn("[TECTRA TLE] Redis read skipped:", err);
    }
  }

  try {
    const settled = await Promise.allSettled(
      TARGETS.map((t) => fetchOneTle(t.id, t.query, t.label))
    );
    const satellites: SatelliteTleEntry[] = [];
    for (const s of settled) {
      if (s.status === "fulfilled" && s.value) satellites.push(s.value);
    }

    if (satellites.length === 0) {
      return NextResponse.json(
        {
          source: "NOMINAL",
          fetchedAtUtc: new Date().toISOString(),
          satellites: [],
        } satisfies TleResponse,
        { headers: { "Cache-Control": "public, s-maxage=300" } }
      );
    }

    const payload: TleResponse = {
      source: "CELESTRAK_LIVE",
      fetchedAtUtc: new Date().toISOString(),
      satellites,
    };

    if (redis) {
      try {
        await redis.set(TLE_CACHE_KEY, JSON.stringify(payload), { ex: TLE_TTL_SEC });
      } catch (err) {
        console.warn("[TECTRA TLE] Redis write skipped:", err);
      }
    }

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200" },
    });
  } catch (err) {
    console.warn("[TECTRA TLE] CelesTrak fetch failed:", err);
    return NextResponse.json(
      {
        source: "NOMINAL",
        fetchedAtUtc: new Date().toISOString(),
        satellites: [],
      } satisfies TleResponse,
      { headers: { "Cache-Control": "public, s-maxage=300" } }
    );
  }
}
