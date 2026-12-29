import { redis } from "@/lib/redis";
import { computeEtasV12Forecast, type Trailing365Counts } from "@/lib/oef";
import type { RegionalSeismicity, SeismicEvent } from "@/lib/telemetry-types";

const TRAILING_365_KEY = "tectra:oef:trailing365";
const TRAILING_365_TTL_SEC = 24 * 3600;
const CATALOG_60D_KEY = "tectra:oef:catalog60d";
const CATALOG_60D_MAX_EVENTS = 400;
const CATALOG_60D_WINDOW_DAYS = 65;
const CATALOG_SEED_KEY = "tectra:oef:catalog60d:seeded";
const CATALOG_SEED_TTL_SEC = 12 * 3600;
const FALLBACK_TRAILING_365: Trailing365Counts = {
  m3Count365d: 260,
  m4Count365d: 28,
  source: "DEFAULT_2026",
};

interface InternalSeismicEvent extends SeismicEvent {
  lat: number;
  lon: number;
  timeMs: number;
  magType?: string | null;
}

const USER_AGENT =
  "TECTRA-Observatory/2.1 (Assam-Meghalaya Geodetic Seismic Pulse)";
const SOURCE_TIMEOUT_MS = 6500;
const EARTH_RADIUS_KM = 6371.0;

const SOURCE_PRIORITY: Record<string, number> = {
  "NCS-India": 0,
  EMSC: 1,
  USGS: 2,
};

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCharCode(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCharCode(parseInt(dec, 10))
    )
    .replace(/&amp;/g, "&");
}

function stripMagnitudePrefix(place: string): string {
  return place
    .replace(/^\s*M\s*[:=]?\s*\d+(?:\.\d+)?\s*[-–—]\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = parseFloat(value.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function parseNcsTime(rawTime: string): number | null {
  const cleaned = rawTime.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;

  const isIst = /\bIST\b/i.test(cleaned);
  const withoutTz = cleaned.replace(/\s*\bIST\b\s*$/i, "").trim();

  // YYYY-MM-DD HH:MM:SS(.sss)?
  const isoLike = withoutTz.match(
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/
  );
  if (isoLike) {
    const [, y, mo, d, h, mi, s = "00"] = isoLike;
    const offset = isIst ? "+05:30" : "Z";
    const ms = Date.parse(`${y}-${mo}-${d}T${h}:${mi}:${s}${offset}`);
    if (Number.isFinite(ms)) return ms;
  }

  // DD-MM-YYYY HH:MM:SS
  const dmyLike = withoutTz.match(
    /^(\d{2})[-/](\d{2})[-/](\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?/
  );
  if (dmyLike) {
    const [, d, mo, y, h, mi, s = "00"] = dmyLike;
    const offset = isIst ? "+05:30" : "Z";
    const ms = Date.parse(`${y}-${mo}-${d}T${h}:${mi}:${s}${offset}`);
    if (Number.isFinite(ms)) return ms;
  }

  const fallback = Date.parse(isIst ? `${withoutTz} GMT+0530` : cleaned);
  return Number.isFinite(fallback) ? fallback : null;
}

function parseNcsLatLon(
  record: Record<string, unknown>
): { lat: number; lon: number } | null {
  const directLat = asNumber(record.latitude ?? record.lat);
  const directLon = asNumber(record.longitude ?? record.lon ?? record.lng);
  if (directLat !== null && directLon !== null) {
    return { lat: directLat, lon: directLon };
  }

  const rawLatLong = asString(record.lat_long ?? record.latLong ?? record.coords);
  if (rawLatLong) {
    const parts = rawLatLong.split(/[,/]/).map((p) => p.trim());
    if (parts.length >= 2) {
      let lat = parseFloat(parts[0]);
      let lon = parseFloat(parts[1]);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        if (/S/i.test(parts[0])) lat = -Math.abs(lat);
        if (/W/i.test(parts[1])) lon = -Math.abs(lon);
        return { lat, lon };
      }
    }
    const pairMatch = rawLatLong.match(
      /(-?\d+(?:\.\d+)?)\s*°?\s*([NS])?\s*[\s,;]+\s*(-?\d+(?:\.\d+)?)\s*°?\s*([EW])?/i
    );
    if (pairMatch) {
      let lat = parseFloat(pairMatch[1]);
      let lon = parseFloat(pairMatch[3]);
      if (/S/i.test(pairMatch[2] ?? "")) lat = -Math.abs(lat);
      if (/W/i.test(pairMatch[4] ?? "")) lon = -Math.abs(lon);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        return { lat, lon };
      }
    }
  }

  return null;
}

function parseNcsMagDepth(
  record: Record<string, unknown>
): { mag: number; depthKm: number } | null {
  let mag = asNumber(record.magnitude ?? record.mag);
  let depthKm = asNumber(record.depth ?? record.event_depth ?? record.depth_km);

  const rawMagDepth = asString(record.magnitude_depth ?? record.mag_depth);
  if (rawMagDepth) {
    if (mag === null) {
      const mMatch =
        rawMagDepth.match(/M(?:ag(?:nitude)?)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i) ??
        rawMagDepth.match(/(\d+(?:\.\d+)?)/);
      if (mMatch) mag = parseFloat(mMatch[1]);
    }
    if (depthKm === null) {
      const dMatch =
        rawMagDepth.match(/D(?:epth)?\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(?:km)?/i) ??
        rawMagDepth.match(/[,/|(]\s*(\d+(?:\.\d+)?)\s*(?:km)?/i);
      if (dMatch) depthKm = parseFloat(dMatch[1]);
    }
  }

  if (mag === null || !Number.isFinite(mag)) return null;
  return {
    mag,
    depthKm: depthKm !== null && Number.isFinite(depthKm) ? Math.max(0, depthKm) : 10,
  };
}

async function fetchNcsIndia(
  centerLat: number,
  centerLon: number
): Promise<InternalSeismicEvent[]> {
  const res = await fetch("https://riseq.seismo.gov.in/riseq/earthquake", {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`NCS HTTP ${res.status}`);
  }

  const html = await res.text();
  const events: InternalSeismicEvent[] = [];
  const attrRegex = /data-json\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(html)) !== null) {
    const rawAttr = match[1] ?? match[2] ?? "";
    if (!rawAttr) continue;

    let parsed: unknown;
    try {
      parsed = JSON.parse(decodeHtmlEntities(rawAttr));
    } catch {
      continue;
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      continue;
    }

    const rec = parsed as Record<string, unknown>;
    const eventType = asString(rec.event_type ?? rec.eventType);
    if (eventType && eventType.toLowerCase() !== "reviewed") {
      continue;
    }

    const coords = parseNcsLatLon(rec);
    const magDepth = parseNcsMagDepth(rec);
    const rawTime = asString(rec.origin_time ?? rec.event_time ?? rec.time);
    const timeMs = parseNcsTime(rawTime);

    if (!coords || !magDepth || timeMs === null) continue;

    const rawPlace =
      asString(rec.location ?? rec.event_name ?? rec.place ?? rec.region) ||
      "Northeast India";
    const place = stripMagnitudePrefix(rawPlace) || "Northeast India";
    const distKm = haversineKm(centerLat, centerLon, coords.lat, coords.lon);

    events.push({
      mag: Number(magDepth.mag.toFixed(1)),
      depthKm: Number(magDepth.depthKm.toFixed(1)),
      distKm: Number(distKm.toFixed(1)),
      place,
      source: "NCS-India",
      timeUtc: new Date(timeMs).toISOString(),
      lat: coords.lat,
      lon: coords.lon,
      timeMs,
    });
  }

  return events;
}

interface GeoJsonFeature {
  properties?: {
    mag?: number | null;
    magType?: string | null;
    magtype?: string | null;
    time?: number | string | null;
    place?: string | null;
    flynn_region?: string | null;
  };
  geometry?: {
    coordinates?: number[];
  };
}

interface GeoJsonResponse {
  features?: GeoJsonFeature[];
}

async function fetchEmsc(
  centerLat: number,
  centerLon: number,
  startIso: string
): Promise<InternalSeismicEvent[]> {
  const params = new URLSearchParams({
    format: "json",
    lat: String(centerLat),
    lon: String(centerLon),
    maxradius: "2.25",
    minmag: "1.8",
    start: startIso,
    limit: "50",
  });

  const res = await fetch(
    `https://www.seismicportal.eu/fdsnws/event/1/query?${params.toString()}`,
    {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
      cache: "no-store",
    }
  );

  if (res.status === 204) return [];
  if (!res.ok) {
    throw new Error(`EMSC HTTP ${res.status}`);
  }

  const data = (await res.json()) as GeoJsonResponse;
  const features = Array.isArray(data?.features) ? data.features : [];
  const events: InternalSeismicEvent[] = [];

  for (const f of features) {
    const coords = f.geometry?.coordinates;
    const props = f.properties;
    if (!coords || coords.length < 2 || !props) continue;

    const lon = asNumber(coords[0]);
    const lat = asNumber(coords[1]);
    const rawDepth = asNumber(coords[2]);
    const mag = asNumber(props.mag);
    const timeVal = props.time;
    const timeMs =
      typeof timeVal === "number"
        ? timeVal
        : typeof timeVal === "string"
        ? Date.parse(timeVal)
        : NaN;

    if (lat === null || lon === null || mag === null || !Number.isFinite(timeMs)) {
      continue;
    }

    const depthKm = rawDepth !== null ? Math.max(0, Math.abs(rawDepth)) : 10;
    const place =
      stripMagnitudePrefix(asString(props.flynn_region ?? props.place)) ||
      "Assam–Meghalaya Region";
    const distKm = haversineKm(centerLat, centerLon, lat, lon);

    events.push({
      mag: Number(mag.toFixed(1)),
      magType: asString(props.magtype ?? props.magType) || null,
      depthKm: Number(depthKm.toFixed(1)),
      distKm: Number(distKm.toFixed(1)),
      place,
      source: "EMSC",
      timeUtc: new Date(timeMs).toISOString(),
      lat,
      lon,
      timeMs,
    });
  }

  return events;
}

async function fetchUsgs(
  centerLat: number,
  centerLon: number,
  radiusKm: number,
  startIso: string
): Promise<InternalSeismicEvent[]> {
  const params = new URLSearchParams({
    format: "geojson",
    latitude: String(centerLat),
    longitude: String(centerLon),
    maxradiuskm: String(radiusKm),
    minmagnitude: "1.8",
    starttime: startIso,
    limit: "50",
  });

  const res = await fetch(
    `https://earthquake.usgs.gov/fdsnws/event/1/query?${params.toString()}`,
    {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new Error(`USGS HTTP ${res.status}`);
  }

  const data = (await res.json()) as GeoJsonResponse;
  const features = Array.isArray(data?.features) ? data.features : [];
  const events: InternalSeismicEvent[] = [];

  for (const f of features) {
    const coords = f.geometry?.coordinates;
    const props = f.properties;
    if (!coords || coords.length < 2 || !props) continue;

    const lon = asNumber(coords[0]);
    const lat = asNumber(coords[1]);
    const rawDepth = asNumber(coords[2]);
    const mag = asNumber(props.mag);
    const timeVal = props.time;
    const timeMs =
      typeof timeVal === "number"
        ? timeVal
        : typeof timeVal === "string"
        ? Date.parse(timeVal)
        : NaN;

    if (lat === null || lon === null || mag === null || !Number.isFinite(timeMs)) {
      continue;
    }

    const depthKm = rawDepth !== null ? Math.max(0, rawDepth) : 10;
    const place =
      stripMagnitudePrefix(asString(props.place)) || "Assam–Meghalaya Region";
    const distKm = haversineKm(centerLat, centerLon, lat, lon);

    events.push({
      mag: Number(mag.toFixed(1)),
      magType: asString(props.magType ?? props.magtype) || null,
      depthKm: Number(depthKm.toFixed(1)),
      distKm: Number(distKm.toFixed(1)),
      place,
      source: "USGS",
      timeUtc: new Date(timeMs).toISOString(),
      lat,
      lon,
      timeMs,
    });
  }

  return events;
}

function deduplicateEvents(
  candidates: InternalSeismicEvent[]
): InternalSeismicEvent[] {
  const ordered = [...candidates].sort((a, b) => {
    const pDiff = (SOURCE_PRIORITY[a.source] ?? 99) - (SOURCE_PRIORITY[b.source] ?? 99);
    if (pDiff !== 0) return pDiff;
    return b.timeMs - a.timeMs;
  });

  const kept: InternalSeismicEvent[] = [];
  for (const ev of ordered) {
    const isDuplicate = kept.some((k) => {
      if (Math.abs(ev.timeMs - k.timeMs) > 60_000) return false;
      return haversineKm(ev.lat, ev.lon, k.lat, k.lon) <= 35;
    });
    if (!isDuplicate) {
      kept.push(ev);
    }
  }

  return kept.sort((a, b) => b.timeMs - a.timeMs);
}

interface CompactCatalogEntry {
  m: number;
  mt?: string;
  la: number;
  lo: number;
  d: number;
  t: number;
  s: string;
}

async function fetchCatalog60dBackfill(
  centerLat: number,
  centerLon: number,
  radiusKm: number,
  nowMs: number
): Promise<InternalSeismicEvent[]> {
  const startIso = new Date(nowMs - 60 * 86_400_000)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");

  const usgsParams = new URLSearchParams({
    format: "geojson",
    latitude: String(centerLat),
    longitude: String(centerLon),
    maxradiuskm: String(radiusKm),
    minmagnitude: "2.0",
    starttime: startIso,
    limit: "500",
  });
  const emscParams = new URLSearchParams({
    format: "json",
    lat: String(centerLat),
    lon: String(centerLon),
    maxradius: "2.25",
    minmag: "2.0",
    start: startIso,
    limit: "500",
  });

  const [uRes, eRes] = await Promise.allSettled([
    fetch(`https://earthquake.usgs.gov/fdsnws/event/1/query?${usgsParams.toString()}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    }).then(async (r) => (r.ok ? ((await r.json()) as GeoJsonResponse) : { features: [] })),
    fetch(`https://www.seismicportal.eu/fdsnws/event/1/query?${emscParams.toString()}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    }).then(async (r) =>
      r.status === 204 ? { features: [] } : r.ok ? ((await r.json()) as GeoJsonResponse) : { features: [] }
    ),
  ]);

  const seeded: InternalSeismicEvent[] = [];
  const pushGeo = (res: PromiseSettledResult<GeoJsonResponse>, source: string) => {
    if (res.status !== "fulfilled" || !Array.isArray(res.value.features)) return;
    for (const f of res.value.features) {
      const coords = f.geometry?.coordinates;
      const props = f.properties;
      if (!coords || coords.length < 2 || !props) continue;
      const lon = asNumber(coords[0]);
      const lat = asNumber(coords[1]);
      const mag = asNumber(props.mag);
      const timeVal = props.time;
      const timeMs =
        typeof timeVal === "number" ? timeVal : typeof timeVal === "string" ? Date.parse(timeVal) : NaN;
      if (lat === null || lon === null || mag === null || !Number.isFinite(timeMs)) continue;
      const distKm = haversineKm(centerLat, centerLon, lat, lon);
      if (distKm > radiusKm) continue;
      seeded.push({
        mag: Number(mag.toFixed(1)),
        magType: asString(props.magType ?? props.magtype) || null,
        depthKm: Number(Math.max(0, Math.abs(asNumber(coords[2]) ?? 15)).toFixed(1)),
        distKm: Number(distKm.toFixed(1)),
        place: "",
        source,
        timeUtc: new Date(timeMs).toISOString(),
        lat,
        lon,
        timeMs,
      });
    }
  };
  pushGeo(uRes, "USGS");
  pushGeo(eRes, "EMSC");
  return seeded;
}

async function mergeRollingCatalog60d(
  liveEvents14d: InternalSeismicEvent[],
  centerLat: number,
  centerLon: number,
  radiusKm: number,
  nowMs: number
): Promise<InternalSeismicEvent[]> {
  let existing: InternalSeismicEvent[] = [];
  let alreadySeeded = false;

  if (redis) {
    try {
      const [rawCat, rawSeed] = await Promise.all([
        redis.get(CATALOG_60D_KEY),
        redis.get(CATALOG_SEED_KEY),
      ]);
      alreadySeeded = Boolean(rawSeed);
      if (rawCat) {
        const parsed = (typeof rawCat === "string" ? JSON.parse(rawCat) : rawCat) as CompactCatalogEntry[];
        if (Array.isArray(parsed)) {
          existing = parsed
            .filter(
              (c) =>
                c &&
                Number.isFinite(c.m) &&
                Number.isFinite(c.la) &&
                Number.isFinite(c.lo) &&
                Number.isFinite(c.t)
            )
            .map((c) => ({
              mag: c.m,
              magType: c.mt ?? null,
              depthKm: Number.isFinite(c.d) ? c.d : 15,
              distKm: haversineKm(centerLat, centerLon, c.la, c.lo),
              place: "",
              source: c.s || "EMSC",
              timeUtc: new Date(c.t).toISOString(),
              lat: c.la,
              lon: c.lo,
              timeMs: c.t,
            }));
        }
      }
    } catch (err) {
      console.warn("[TECTRA Seismicity] catalog60d Redis read skipped:", err);
    }
  }

  let combined: InternalSeismicEvent[] = [...existing, ...liveEvents14d];

  if (existing.length < 60 && !alreadySeeded) {
    try {
      const backfill = await fetchCatalog60dBackfill(centerLat, centerLon, radiusKm, nowMs);
      if (backfill.length > 0) {
        combined = [...combined, ...backfill];
      }
      if (redis) {
        await redis.set(CATALOG_SEED_KEY, "1", { ex: CATALOG_SEED_TTL_SEC });
      }
    } catch (err) {
      console.warn("[TECTRA Seismicity] 60d backfill skipped:", err);
    }
  }

  const cutoffMs = nowMs - CATALOG_60D_WINDOW_DAYS * 86_400_000;
  const bounded = combined.filter(
    (ev) => ev.distKm <= radiusKm && ev.timeMs >= cutoffMs && ev.timeMs <= nowMs + 60_000 && ev.mag >= 1.8
  );
  const merged = deduplicateEvents(bounded).slice(0, CATALOG_60D_MAX_EVENTS);

  if (redis && merged.length > 0) {
    try {
      const compact: CompactCatalogEntry[] = merged.map((ev) => ({
        m: Number(ev.mag.toFixed(1)),
        ...(ev.magType ? { mt: ev.magType } : {}),
        la: Number(ev.lat.toFixed(4)),
        lo: Number(ev.lon.toFixed(4)),
        d: Number(ev.depthKm.toFixed(1)),
        t: ev.timeMs,
        s: ev.source,
      }));
      await redis.set(CATALOG_60D_KEY, JSON.stringify(compact));
    } catch (err) {
      console.warn("[TECTRA Seismicity] catalog60d Redis write skipped:", err);
    }
  }

  return merged;
}

export async function fetchTrailing365dKopiliCounts(
  centerLat = 25.75,
  centerLon = 92.25,
  radiusKm = 250
): Promise<Trailing365Counts> {
  if (redis) {
    try {
      const raw = await redis.get(TRAILING_365_KEY);
      if (raw) {
        const parsed = (typeof raw === "string" ? JSON.parse(raw) : raw) as Trailing365Counts;
        if (
          parsed &&
          typeof parsed.m3Count365d === "number" &&
          typeof parsed.m4Count365d === "number" &&
          Number.isFinite(parsed.m3Count365d) &&
          Number.isFinite(parsed.m4Count365d)
        ) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn("[TECTRA Seismicity] trailing365 Redis read skipped:", err);
    }
  }

  const startIso = new Date(Date.now() - 365 * 86_400_000)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");

  const usgsParams = new URLSearchParams({
    format: "geojson",
    latitude: String(centerLat),
    longitude: String(centerLon),
    maxradiuskm: String(radiusKm),
    minmagnitude: "3.0",
    starttime: startIso,
    limit: "1000",
  });
  const emscParams = new URLSearchParams({
    format: "json",
    lat: String(centerLat),
    lon: String(centerLon),
    maxradius: "2.25",
    minmag: "3.0",
    start: startIso,
    limit: "1000",
  });

  const [uRes, eRes] = await Promise.allSettled([
    fetch(`https://earthquake.usgs.gov/fdsnws/event/1/query?${usgsParams.toString()}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    }).then(async (r) => (r.ok ? ((await r.json()) as GeoJsonResponse) : { features: [] })),
    fetch(`https://www.seismicportal.eu/fdsnws/event/1/query?${emscParams.toString()}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    }).then(async (r) =>
      r.status === 204 ? { features: [] } : r.ok ? ((await r.json()) as GeoJsonResponse) : { features: [] }
    ),
  ]);

  const raw: InternalSeismicEvent[] = [];
  const pushGeo = (res: PromiseSettledResult<GeoJsonResponse>, source: string) => {
    if (res.status !== "fulfilled" || !Array.isArray(res.value.features)) return;
    for (const f of res.value.features) {
      const coords = f.geometry?.coordinates;
      const props = f.properties;
      if (!coords || coords.length < 2 || !props) continue;
      const lon = asNumber(coords[0]);
      const lat = asNumber(coords[1]);
      const mag = asNumber(props.mag);
      const timeVal = props.time;
      const timeMs =
        typeof timeVal === "number" ? timeVal : typeof timeVal === "string" ? Date.parse(timeVal) : NaN;
      if (lat === null || lon === null || mag === null || !Number.isFinite(timeMs)) continue;
      const distKm = haversineKm(centerLat, centerLon, lat, lon);
      if (distKm > radiusKm) continue;
      raw.push({
        mag,
        depthKm: Math.max(0, Math.abs(asNumber(coords[2]) ?? 15)),
        distKm,
        place: "",
        source,
        timeUtc: new Date(timeMs).toISOString(),
        lat,
        lon,
        timeMs,
      });
    }
  };

  pushGeo(uRes, "USGS");
  pushGeo(eRes, "EMSC");

  if (raw.length === 0) {
    return FALLBACK_TRAILING_365;
  }

  const deduped = deduplicateEvents(raw);
  const result: Trailing365Counts = {
    m3Count365d: deduped.filter((ev) => ev.mag >= 3.0).length,
    m4Count365d: deduped.filter((ev) => ev.mag >= 4.0).length,
    source: "LIVE_USGS_EMSC",
  };

  if (redis) {
    try {
      await redis.set(TRAILING_365_KEY, JSON.stringify(result), { ex: TRAILING_365_TTL_SEC });
    } catch (err) {
      console.warn("[TECTRA Seismicity] trailing365 Redis write skipped:", err);
    }
  }
  return result;
}

export async function fetchLiveRegionalSeismicity(
  centerLat = 25.75,
  centerLon = 92.25,
  radiusKm = 250,
  daysBack = 14
): Promise<RegionalSeismicity> {
  const nowMs = Date.now();
  const cutoff14dMs = nowMs - daysBack * 86_400_000;
  const cutoff48hMs = nowMs - 48 * 3_600_000;
  const startIso = new Date(cutoff14dMs).toISOString().replace(/\.\d{3}Z$/, "Z");

  const [[ncsRes, emscRes, usgsRes], trailing365] = await Promise.all([
    Promise.allSettled([
      fetchNcsIndia(centerLat, centerLon),
      fetchEmsc(centerLat, centerLon, startIso),
      fetchUsgs(centerLat, centerLon, radiusKm, startIso),
    ]),
    fetchTrailing365dKopiliCounts(centerLat, centerLon, radiusKm).catch(
      () => FALLBACK_TRAILING_365
    ),
  ]);

  const activeSources: string[] = [];
  const rawEvents: InternalSeismicEvent[] = [];

  if (ncsRes.status === "fulfilled") {
    activeSources.push("NCS-India");
    rawEvents.push(...ncsRes.value);
  } else {
    console.warn("[TECTRA Seismicity] NCS-India failed:", ncsRes.reason);
  }
  if (emscRes.status === "fulfilled") {
    activeSources.push("EMSC");
    rawEvents.push(...emscRes.value);
  } else {
    console.warn("[TECTRA Seismicity] EMSC failed:", emscRes.reason);
  }
  if (usgsRes.status === "fulfilled") {
    activeSources.push("USGS");
    rawEvents.push(...usgsRes.value);
  } else {
    console.warn("[TECTRA Seismicity] USGS failed:", usgsRes.reason);
  }

  const fetchedAt = new Date().toISOString();

  if (activeSources.length === 0) {
    return {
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
      fetchedAt,
      cacheHit: false,
      stale: true,
    };
  }

  const inWindow = rawEvents.filter(
    (ev) =>
      ev.distKm <= radiusKm &&
      ev.timeMs >= cutoff14dMs &&
      ev.timeMs <= nowMs + 60_000 &&
      ev.mag >= 1.8
  );

  const unique = deduplicateEvents(inWindow);

  const events14d = unique.length;
  const events48h = unique.filter((ev) => ev.timeMs >= cutoff48hMs).length;
  const nearKopili100km = unique.filter((ev) => ev.distKm <= 100).length;
  const maxMag14d =
    unique.length > 0
      ? Number(Math.max(...unique.map((ev) => ev.mag)).toFixed(1))
      : 0;

  let benioff14d = 0;
  let benioff48h = 0;
  for (const ev of unique) {
    const energy = Math.pow(10, 11.8 + 1.5 * ev.mag);
    const attenuatedStrain = Math.sqrt(energy) * Math.exp(-ev.distKm / 120);
    benioff14d += attenuatedStrain;
    if (ev.timeMs >= cutoff48hMs) {
      benioff48h += attenuatedStrain;
    }
  }

  const refStrain = Math.sqrt(Math.pow(10, 11.8 + 1.5 * 4.5));
  const strainRatio = (benioff48h * 2.0 + benioff14d * 0.5) / refStrain;

  let bValue: number | null = null;
  if (events14d >= 5) {
    const mags = unique.map((ev) => ev.mag);
    const minMag = Math.min(...mags);
    const meanMag = mags.reduce((acc, m) => acc + m, 0) / mags.length;
    if (meanMag > minMag + 0.05) {
      bValue = Number((Math.LOG10E / (meanMag - (minMag - 0.05))).toFixed(2));
    }
  }

  let stressModifierPct = Math.min(18.0, 6.5 * Math.log1p(strainRatio));
  if (bValue !== null && bValue < 0.75 && nearKopili100km >= 3) {
    stressModifierPct = Math.min(22.0, stressModifierPct + 3.5);
  }
  stressModifierPct = Number(stressModifierPct.toFixed(2));

  const recentEvents: SeismicEvent[] = unique.slice(0, 24).map((ev) => ({
    mag: ev.mag,
    depthKm: ev.depthKm,
    distKm: ev.distKm,
    place: ev.place,
    source: ev.source,
    timeUtc: ev.timeUtc,
    lat: Number(ev.lat.toFixed(4)),
    lon: Number(ev.lon.toFixed(4)),
  }));

  const benioffRefV6 = Math.pow(10, 0.75 * 3.8 + 2.4);
  const benioffV6 = Number(
    (
      unique.reduce((acc, ev) => acc + Math.pow(10, 0.75 * ev.mag + 2.4), 0) /
      benioffRefV6
    ).toFixed(3)
  );

  const catalog60d = await mergeRollingCatalog60d(
    unique,
    centerLat,
    centerLon,
    radiusKm,
    nowMs
  );

  const oefForecast = computeEtasV12Forecast(
    catalog60d.map((ev) => ({
      mag: ev.mag,
      magType: ev.magType ?? null,
      lat: ev.lat,
      lon: ev.lon,
      depthKm: ev.depthKm,
      timeMs: ev.timeMs,
    })),
    nowMs,
    trailing365
  );

  const latestEvent =
    recentEvents.length > 0
      ? `M${recentEvents[0].mag.toFixed(1)} · ${recentEvents[0].place} (${recentEvents[0].distKm.toFixed(0)} km, ${recentEvents[0].source})`
      : `No M≥1.8 events in ${radiusKm} km window (${daysBack}d)`;

  return {
    sources: activeSources,
    events14d,
    events48h,
    nearKopili100km,
    maxMag14d,
    bValue,
    benioffStrainIndex: Number(strainRatio.toFixed(3)),
    benioffV6,
    stressModifierPct,
    latestEvent,
    recentEvents,
    oefForecast,
    fetchedAt,
    cacheHit: false,
    stale: false,
  };
}
