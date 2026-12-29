export type HazardStatus = "NORMAL" | "ADVISORY" | "CRITICAL";

export interface MultiEngineEntry {
  engine: string;
  probability: number;
  status: HazardStatus | string;
  horizonDays?: number;
}

export interface SensorAttribution {
  nisarLband: number;
  sentinelCband: number;
  temporalHead: number;
}

export interface SensorHealth {
  nisarLive: boolean;
  sentinelLive: boolean;
  nisarGranule: string | null;
  sentinelGranule: string | null;
}

export interface SeismicEvent {
  mag: number;
  depthKm: number;
  distKm: number;
  place: string;
  source: "NCS-India" | "EMSC" | "USGS" | string;
  timeUtc: string;
  lat?: number;
  lon?: number;
}

export interface OefHorizonForecast {
  probPct: number;
  expectedCount: number;
}

export interface OefSpatialHotspot {
  lat: number;
  lon: number;
  rate7d: number;
  relativeGain: number;
}

export interface OefCityShaking {
  id: string;
  name: string;
  lat: number;
  lon: number;
  siteClass: string;
  siteLabel: string;
  probMmi3_7d: number;
  probMmi4_7d: number;
  rateRatio: number;
  levelLabel: string;
}

export interface OefForecast {
  modelVersion: string;
  m3_24h: OefHorizonForecast;
  m3_7d: OefHorizonForecast;
  m4_7d: OefHorizonForecast;
  m5_30d: OefHorizonForecast;
  bPositive: number | null;
  bPlusN50?: number | null;
  bPlusSe?: number | null;
  deltaBPlusN?: number | null;
  bPlusSpanDays?: number | null;
  dcfsTotalKpa: number;
  dcfsShallowKpa: number;
  nLoadingEvents: number;
  peakDcfsKpa?: number;
  peakDcfsNode?: string;
  peakDcfsFault?: string;
  shallowCount14d: number;
  deepCount14d: number;
  trailingM3PerDay: number;
  trailingM4PerWeek: number;
  spatialHotspots?: OefSpatialHotspot[];
  cityShaking?: OefCityShaking[];
  updatedAtUtc: string;
}

export interface TelemetryHistoryPoint {
  tsUtc: string;
  macroProbability: number;
  orbitalProbability: number;
  stressModPct: number;
  pM3_24h: number;
  pM4_7d: number;
  events48h: number;
  benioffV6: number;
}

export interface OefVerificationStats {
  totalIssued: number;
  scored24hCount: number;
  scored7dCount: number;
  bss24h: number | null;
  bss7d: number | null;
  brierModel24h: number | null;
  brierClim24h: number | null;
  brierModel7d: number | null;
  brierClim7d: number | null;
  lastScoredUtc: string | null;
}

export interface RegionalSeismicity {
  sources: string[];
  events14d: number;
  events48h: number;
  nearKopili100km: number;
  maxMag14d: number;
  bValue: number | null;
  benioffStrainIndex: number;
  benioffV6?: number;
  stressModifierPct: number;
  latestEvent: string;
  recentEvents: SeismicEvent[];
  oefForecast?: OefForecast;
  fetchedAt?: string;
  cacheHit?: boolean;
  stale?: boolean;
}

export interface TelemetryMetrics {
  maxSlipMm: number;
  scarpDelayMm: number;
  sceneNoiseMm: number;
  confidence: number;
  temporalCreepMm: number;
  seismicStressModifierPct: number;
}

export interface TelemetryPayload {
  lat: number;
  lng: number;
  macroProbability: number;
  orbitalProbability: number;
  ttf: number;
  timestamp: string;
  engine: string;
  granule: string;
  status: HazardStatus;
  metrics: TelemetryMetrics;
  sensorHealth: SensorHealth;
  sensorAttribution: SensorAttribution;
  regionalSeismicity: RegionalSeismicity | null;
  oefForecast?: OefForecast | null;
  telemetryHistory?: TelemetryHistoryPoint[];
  oefVerification?: OefVerificationStats | null;
  heatmapUrl: string | null;
  mapAssets: {
    displacementHeatmap: string | null;
    sarAmplitude: string | null;
  };
  multiEngine: MultiEngineEntry[];
}

export function clampProbability(prob: number): number {
  if (!Number.isFinite(prob)) return 0.1;
  return Number(Math.min(99.9, Math.max(0.1, prob)).toFixed(2));
}

export function deriveHazardStatus(prob: number): HazardStatus {
  if (prob >= 80) return "CRITICAL";
  if (prob >= 50) return "ADVISORY";
  return "NORMAL";
}

export function getHazardColor(prob: number): string {
  const status = deriveHazardStatus(prob);
  if (status === "CRITICAL") return "#FF2A36";
  if (status === "ADVISORY") return "#F59E0B";
  return "#00F0FF";
}

export function getStatusColor(status: string): string {
  switch (status?.toUpperCase()) {
    case "CRITICAL":
      return "#FF2A36";
    case "ADVISORY":
      return "#F59E0B";
    default:
      return "#00F0FF";
  }
}
