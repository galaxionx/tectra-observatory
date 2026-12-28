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
