import { redis, TELEMETRY_KEY } from "@/lib/redis";
import type {
  OefForecast,
  OefVerificationStats,
  RegionalSeismicity,
  SeismicEvent,
  TelemetryHistoryPoint,
} from "@/lib/telemetry-types";

export const HISTORY_KEY = "tectra:history:14d";
export const LEDGER_KEY = "tectra:oef:ledger";
const MAX_HISTORY_POINTS = 336; // 14 days * 24 hourly snapshots
const MAX_LEDGER_ENTRIES = 240;

interface LedgerEntry {
  bucket: string; // YYYY-MM-DDTHH (00/06/12/18 UTC)
  issuedAtUtc: string;
  pM3_24h: number; // probability in [0, 1]
  pM4_7d: number;
  climM3_24h: number;
  climM4_7d: number;
  scored24h: boolean;
  obsM3_24h: 0 | 1 | null;
  scored7d: boolean;
  obsM4_7d: 0 | 1 | null;
}

function parseJson<T>(raw: unknown): T | null {
  if (!raw) return null;
  try {
    return (typeof raw === "string" ? JSON.parse(raw) : raw) as T;
  } catch {
    return null;
  }
}

function hourKeyUtc(iso: string): string {
  return iso.slice(0, 13); // YYYY-MM-DDTHH
}

function sixHourBucketUtc(nowMs: number): string {
  const d = new Date(nowMs);
  const h = Math.floor(d.getUTCHours() / 6) * 6;
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}T${String(h).padStart(2, "0")}`;
}

export async function recordHistoryPoint(
  seismicity: RegionalSeismicity,
  oef: OefForecast | undefined
): Promise<void> {
  if (!redis || !oef) return;
  try {
    let orbitalProb = 2.45;
    const rawTel = await redis.get(TELEMETRY_KEY);
    const parsedTel = parseJson<Record<string, unknown>>(rawTel);
    if (parsedTel && typeof parsedTel.orbitalProbability === "number") {
      orbitalProb = parsedTel.orbitalProbability;
    }

    const nowIso = new Date().toISOString();
    const curHour = hourKeyUtc(nowIso);
    const stressModPct = Number(seismicity.stressModifierPct ?? 0);
    const macroProb = Math.min(99.9, Math.max(0.1, Number((orbitalProb + stressModPct).toFixed(2))));

    const point: TelemetryHistoryPoint = {
      tsUtc: nowIso,
      macroProbability: macroProb,
      orbitalProbability: Number(orbitalProb.toFixed(2)),
      stressModPct: Number(stressModPct.toFixed(2)),
      pM3_24h: oef.m3_24h.probPct,
      pM4_7d: oef.m4_7d.probPct,
      events48h: seismicity.events48h,
      benioffV6: Number((seismicity.benioffV6 ?? seismicity.benioffStrainIndex ?? 0).toFixed(3)),
    };

    const existing = await redis.lrange(HISTORY_KEY, 0, 0);
    const latest = existing.length > 0 ? parseJson<TelemetryHistoryPoint>(existing[0]) : null;
    if (latest?.tsUtc && hourKeyUtc(latest.tsUtc) === curHour) {
      await redis.lset(HISTORY_KEY, 0, JSON.stringify(point));
    } else {
      await redis.lpush(HISTORY_KEY, JSON.stringify(point));
      await redis.ltrim(HISTORY_KEY, 0, MAX_HISTORY_POINTS - 1);
    }
  } catch (err) {
    console.warn("[TECTRA Ledger] History write skipped:", err);
  }
}

export async function readTelemetryHistory(limit = 336): Promise<TelemetryHistoryPoint[]> {
  if (!redis) return [];
  try {
    const rawList = await redis.lrange(HISTORY_KEY, 0, Math.max(0, limit - 1));
    const parsed: TelemetryHistoryPoint[] = [];
    for (const item of rawList) {
      const p = parseJson<TelemetryHistoryPoint>(item);
      if (p && typeof p.tsUtc === "string" && Number.isFinite(p.macroProbability)) {
        parsed.push(p);
      }
    }
    return parsed.reverse(); // oldest -> newest for sparkline
  } catch (err) {
    console.warn("[TECTRA Ledger] History read failed:", err);
    return [];
  }
}

function computeVerificationStats(entries: LedgerEntry[]): OefVerificationStats {
  const s24 = entries.filter((e) => e.scored24h && e.obsM3_24h !== null);
  const s7 = entries.filter((e) => e.scored7d && e.obsM4_7d !== null);

  let brierModel24h: number | null = null;
  let brierClim24h: number | null = null;
  let bss24h: number | null = null;
  if (s24.length >= 1) {
    brierModel24h = s24.reduce((a, e) => a + Math.pow(e.pM3_24h - (e.obsM3_24h ?? 0), 2), 0) / s24.length;
    brierClim24h = s24.reduce((a, e) => a + Math.pow(e.climM3_24h - (e.obsM3_24h ?? 0), 2), 0) / s24.length;
    if (s24.length >= 3 && brierClim24h > 1e-6) {
      bss24h = Number((1 - brierModel24h / brierClim24h).toFixed(3));
    }
  }

  let brierModel7d: number | null = null;
  let brierClim7d: number | null = null;
  let bss7d: number | null = null;
  if (s7.length >= 1) {
    brierModel7d = s7.reduce((a, e) => a + Math.pow(e.pM4_7d - (e.obsM4_7d ?? 0), 2), 0) / s7.length;
    brierClim7d = s7.reduce((a, e) => a + Math.pow(e.climM4_7d - (e.obsM4_7d ?? 0), 2), 0) / s7.length;
    if (s7.length >= 3 && brierClim7d > 1e-6) {
      bss7d = Number((1 - brierModel7d / brierClim7d).toFixed(3));
    }
  }

  const lastScored = entries
    .filter((e) => e.scored24h || e.scored7d)
    .map((e) => e.issuedAtUtc)
    .sort()
    .pop() ?? null;

  return {
    totalIssued: entries.length,
    scored24hCount: s24.length,
    scored7dCount: s7.length,
    bss24h,
    bss7d,
    brierModel24h: brierModel24h !== null ? Number(brierModel24h.toFixed(4)) : null,
    brierClim24h: brierClim24h !== null ? Number(brierClim24h.toFixed(4)) : null,
    brierModel7d: brierModel7d !== null ? Number(brierModel7d.toFixed(4)) : null,
    brierClim7d: brierClim7d !== null ? Number(brierClim7d.toFixed(4)) : null,
    lastScoredUtc: lastScored,
  };
}

export async function updateAndScoreLedger(
  oef: OefForecast | undefined,
  catalog14d: SeismicEvent[]
): Promise<OefVerificationStats | null> {
  if (!redis || !oef) return null;
  try {
    const raw = await redis.get(LEDGER_KEY);
    let entries = parseJson<LedgerEntry[]>(raw);
    if (!Array.isArray(entries)) entries = [];

    const nowMs = Date.now();
    const bucket = sixHourBucketUtc(nowMs);
    let dirty = false;

    // 1) Score elapsed 24h / 7d forecast horizons against live 14-day catalog
    const parsedEvents = catalog14d
      .map((ev) => ({
        t: Date.parse(ev.timeUtc),
        mag: ev.mag,
        distKm: ev.distKm,
      }))
      .filter((e) => Number.isFinite(e.t) && e.distKm <= 250);

    for (const entry of entries) {
      const issuedMs = Date.parse(entry.issuedAtUtc);
      if (!Number.isFinite(issuedMs)) continue;

      if (!entry.scored24h && nowMs >= issuedMs + 24 * 3_600_000) {
        const hit = parsedEvents.some(
          (e) => e.t >= issuedMs && e.t < issuedMs + 24 * 3_600_000 && e.mag >= 3.0
        );
        entry.obsM3_24h = hit ? 1 : 0;
        entry.scored24h = true;
        dirty = true;
      }

      if (!entry.scored7d && nowMs >= issuedMs + 7 * 86_400_000) {
        const hit = parsedEvents.some(
          (e) => e.t >= issuedMs && e.t < issuedMs + 7 * 86_400_000 && e.mag >= 4.0
        );
        entry.obsM4_7d = hit ? 1 : 0;
        entry.scored7d = true;
        dirty = true;
      }
    }

    // 2) Record 1 new prospective forecast per 6-hour UTC bucket
    if (!entries.some((e) => e.bucket === bucket)) {
      const clim24h = 1 - Math.exp(-Math.max(oef.trailingM3PerDay, 1e-6));
      const clim7d = 1 - Math.exp(-Math.max(oef.trailingM4PerWeek, 1e-6));
      entries.push({
        bucket,
        issuedAtUtc: new Date(nowMs).toISOString(),
        pM3_24h: Number((oef.m3_24h.probPct / 100).toFixed(4)),
        pM4_7d: Number((oef.m4_7d.probPct / 100).toFixed(4)),
        climM3_24h: Number(clim24h.toFixed(4)),
        climM4_7d: Number(clim7d.toFixed(4)),
        scored24h: false,
        obsM3_24h: null,
        scored7d: false,
        obsM4_7d: null,
      });
      if (entries.length > MAX_LEDGER_ENTRIES) {
        entries = entries.slice(entries.length - MAX_LEDGER_ENTRIES);
      }
      dirty = true;
    }

    if (dirty) {
      await redis.set(LEDGER_KEY, JSON.stringify(entries));
    }

    return computeVerificationStats(entries);
  } catch (err) {
    console.warn("[TECTRA Ledger] Verification ledger error:", err);
    return null;
  }
}

export async function readVerificationStats(): Promise<OefVerificationStats | null> {
  if (!redis) return null;
  try {
    const raw = await redis.get(LEDGER_KEY);
    const entries = parseJson<LedgerEntry[]>(raw);
    if (!Array.isArray(entries)) return null;
    return computeVerificationStats(entries);
  } catch (err) {
    console.warn("[TECTRA Ledger] Verification read failed:", err);
    return null;
  }
}
