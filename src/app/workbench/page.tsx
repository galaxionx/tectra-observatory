"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import LandingNavbar from "@/components/landing/LandingNavbar";
import Starfield from "@/components/workbench/Starfield";
import MissionStatusBar, { type WorkbenchTab } from "@/components/workbench/MissionStatusBar";
import type { PresetMode } from "@/components/workbench/ScenarioSelector";
import RadarViewport from "@/components/workbench/RadarViewport";
import PredictionDashboard, { MultiEngineAuditCard } from "@/components/workbench/PredictionDashboard";
import PlateVelocityCard from "@/components/workbench/PlateVelocityCard";
import ShortTermForecastCard from "@/components/workbench/ShortTermForecastCard";
import CityShakingCard from "@/components/workbench/CityShakingCard";
import RegionalSeismicityCard from "@/components/workbench/RegionalSeismicityCard";
import CrustalDepthCard from "@/components/workbench/CrustalDepthCard";
import SatellitePassCard from "@/components/workbench/SatellitePassCard";
import TelemetrySyncCard from "@/components/workbench/TelemetrySyncCard";
import MobileWorkbenchView from "@/components/mobile/MobileWorkbenchView";
import {
  clampProbability,
  deriveHazardStatus,
  getHazardColor,
  type MultiEngineEntry,
  type RegionalSeismicity,
  type SensorAttribution,
  type SensorHealth,
  type TelemetryMetrics,
  type TelemetryPayload,
} from "@/lib/telemetry-types";

const SEISMIC_POLL_INTERVAL_MS = 5 * 60 * 1000;

function findEngine(
  engines: MultiEngineEntry[] | undefined,
  matcher: (name: string) => boolean
): MultiEngineEntry | undefined {
  return engines?.find((e) => matcher(e.engine.toLowerCase()));
}

function buildPlainExplanation(status: string): string {
  if (status === "CRITICAL") {
    return "Elevated ground stress has been detected along the Kopili Fault. Keep close watch on upcoming radar passes and local tremor updates.";
  }
  if (status === "ADVISORY") {
    return "Slightly elevated ground movement is being tracked along the Kopili Fault. Routine follow-up checks are underway across satellite and ground stations.";
  }
  return "Live telemetry ingested from NASA–ISRO NISAR orbital passes. The Kopili Fault is locked in its natural rest cycle with zero abnormal strain accumulation.";
}

export default function WorkbenchPage() {
  const [preset, setPreset] = useState<PresetMode>("today");
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("overview");
  const [simulatedSlip, setSimulatedSlip] = useState<number>(0);
  const [liveData, setLiveData] = useState<TelemetryPayload | null>(null);
  const [liveSeismicity, setLiveSeismicity] = useState<RegionalSeismicity | null>(null);
  const [isLoadingSeismicity, setIsLoadingSeismicity] = useState<boolean>(true);

  const fetchSeismicityPulse = useCallback(async () => {
    try {
      const res = await fetch("/api/seismicity", { cache: "no-store" });
      if (res.ok) {
        const pulse = (await res.json()) as RegionalSeismicity;
        setLiveSeismicity(pulse);
      }
    } catch (err) {
      console.warn("Live seismicity pulse offline:", err);
    } finally {
      setIsLoadingSeismicity(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = () => {
      fetch("/api/webhook", { cache: "no-store" })
        .then(async (res) => {
          if (!res.ok || cancelled) return;
          const data = (await res.json()) as TelemetryPayload;
          if (cancelled) return;
          setLiveData(data);
          if (data.regionalSeismicity) {
            setLiveSeismicity((prev) => prev ?? data.regionalSeismicity);
          }
        })
        .catch((err) => {
          console.warn("Telemetry webhook offline, using default baseline:", err);
        });

      fetch("/api/seismicity", { cache: "no-store" })
        .then(async (res) => {
          if (!res.ok || cancelled) return;
          const pulse = (await res.json()) as RegionalSeismicity;
          if (!cancelled) setLiveSeismicity(pulse);
        })
        .catch((err) => {
          console.warn("Live seismicity pulse offline:", err);
        })
        .finally(() => {
          if (!cancelled) setIsLoadingSeismicity(false);
        });
    };

    const kickoff = setTimeout(loadInitial, 0);
    const poll = setInterval(() => {
      fetchSeismicityPulse();
    }, SEISMIC_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearTimeout(kickoff);
      clearInterval(poll);
    };
  }, [fetchSeismicityPulse]);

  const activeSeismicity =
    liveSeismicity ?? liveData?.regionalSeismicity ?? null;

  const activeOefForecast = useMemo(() => {
    if (preset === "today") {
      return liveSeismicity?.oefForecast ?? liveData?.oefForecast ?? liveData?.regionalSeismicity?.oefForecast ?? null;
    }
    if (preset === "historical_2021") {
      return {
        modelVersion: "ETAS-i v1.2",
        m3_24h: { probPct: 99.9, expectedCount: 7.5 },
        m3_7d: { probPct: 99.9, expectedCount: 24.8 },
        m4_7d: { probPct: 88.0, expectedCount: 2.3 },
        m5_30d: { probPct: 48.2, expectedCount: 0.66 },
        bPositive: 0.53,
        bPlusN50: 0.53,
        deltaBPlusN: -0.49,
        dcfsTotalKpa: 0.3,
        dcfsShallowKpa: 0.29,
        nLoadingEvents: 1,
        peakDcfsKpa: 1.42,
        peakDcfsNode: "Sonitpur",
        peakDcfsFault: "Kopili",
        shallowCount14d: 34,
        deepCount14d: 16,
        trailingM3PerDay: 0.68,
        trailingM4PerWeek: 0.52,
        cityShaking: [
          { id: "guwahati", name: "Guwahati", lat: 26.1445, lon: 91.7362, siteClass: "C/D", siteLabel: "Brahmaputra Valley Soil", probMmi3_7d: 58.4, probMmi4_7d: 26.2, rateRatio: 4.9, levelLabel: "Elevated" },
          { id: "shillong", name: "Shillong", lat: 25.5788, lon: 91.8933, siteClass: "B", siteLabel: "Plateau Bedrock", probMmi3_7d: 41.2, probMmi4_7d: 14.8, rateRatio: 3.6, levelLabel: "Elevated" },
          { id: "hojai_kopili", name: "Hojai / Kopili", lat: 25.983, lon: 92.85, siteClass: "C", siteLabel: "Kopili Basin Soil", probMmi3_7d: 61.8, probMmi4_7d: 29.5, rateRatio: 5.3, levelLabel: "High" },
          { id: "tezpur", name: "Tezpur", lat: 26.6528, lon: 92.7926, siteClass: "D", siteLabel: "Floodplain Alluvium", probMmi3_7d: 82.6, probMmi4_7d: 51.4, rateRatio: 7.4, levelLabel: "High" },
        ],
        updatedAtUtc: "2021-04-29T02:21:26.000Z",
      };
    }
    const factor = 1 + simulatedSlip / 25;
    return {
      modelVersion: "ETAS-i v1.2 (Sim)",
      m3_24h: { probPct: Math.min(99.9, Number((38.5 * factor).toFixed(1))), expectedCount: Number((0.49 * factor).toFixed(2)) },
      m3_7d: { probPct: Math.min(99.9, Number((96.0 + simulatedSlip * 0.08).toFixed(1))), expectedCount: Number((3.4 * factor).toFixed(2)) },
      m4_7d: { probPct: Math.min(99.9, Number((32.0 * factor).toFixed(1))), expectedCount: Number((0.39 * factor).toFixed(2)) },
      m5_30d: { probPct: Math.min(99.9, Number((16.0 * factor).toFixed(1))), expectedCount: Number((0.18 * factor).toFixed(2)) },
      bPositive: 0.94,
      bPlusN50: 0.94,
      deltaBPlusN: -0.18,
      dcfsTotalKpa: Number((simulatedSlip * 0.04).toFixed(2)),
      dcfsShallowKpa: Number((simulatedSlip * 0.04).toFixed(2)),
      nLoadingEvents: simulatedSlip > 5 ? 1 : 0,
      peakDcfsKpa: Number((simulatedSlip * 0.08).toFixed(2)),
      peakDcfsNode: "Kopili Core",
      peakDcfsFault: "Kopili",
      shallowCount14d: Math.round(12 + simulatedSlip * 0.4),
      deepCount14d: 6,
      trailingM3PerDay: 0.71,
      trailingM4PerWeek: 0.54,
      cityShaking: [
        { id: "guwahati", name: "Guwahati", lat: 26.1445, lon: 91.7362, siteClass: "C/D", siteLabel: "Brahmaputra Valley Soil", probMmi3_7d: Math.min(99.9, Number((7.7 * factor).toFixed(1))), probMmi4_7d: Math.min(99.9, Number((1.8 * factor).toFixed(1))), rateRatio: Number((0.72 * factor).toFixed(2)), levelLabel: 7.7 * factor >= 60 ? "High" : 7.7 * factor >= 35 ? "Elevated" : 7.7 * factor >= 15 ? "Moderate" : "Low" },
        { id: "shillong", name: "Shillong", lat: 25.5788, lon: 91.8933, siteClass: "B", siteLabel: "Plateau Bedrock", probMmi3_7d: Math.min(99.9, Number((5.7 * factor).toFixed(1))), probMmi4_7d: Math.min(99.9, Number((1.3 * factor).toFixed(1))), rateRatio: Number((0.73 * factor).toFixed(2)), levelLabel: 5.7 * factor >= 60 ? "High" : 5.7 * factor >= 35 ? "Elevated" : 5.7 * factor >= 15 ? "Moderate" : "Low" },
        { id: "hojai_kopili", name: "Hojai / Kopili", lat: 25.983, lon: 92.85, siteClass: "C", siteLabel: "Kopili Basin Soil", probMmi3_7d: Math.min(99.9, Number((7.3 * factor).toFixed(1))), probMmi4_7d: Math.min(99.9, Number((1.7 * factor).toFixed(1))), rateRatio: Number((0.73 * factor).toFixed(2)), levelLabel: 7.3 * factor >= 60 ? "High" : 7.3 * factor >= 35 ? "Elevated" : 7.3 * factor >= 15 ? "Moderate" : "Low" },
        { id: "tezpur", name: "Tezpur", lat: 26.6528, lon: 92.7926, siteClass: "D", siteLabel: "Floodplain Alluvium", probMmi3_7d: Math.min(99.9, Number((11.2 * factor).toFixed(1))), probMmi4_7d: Math.min(99.9, Number((3.0 * factor).toFixed(1))), rateRatio: Number((1.02 * factor).toFixed(2)), levelLabel: 11.2 * factor >= 60 ? "High" : 11.2 * factor >= 35 ? "Elevated" : 11.2 * factor >= 15 ? "Moderate" : "Low" },
      ],
      updatedAtUtc: new Date().toISOString(),
    };
  }, [preset, liveSeismicity, liveData, simulatedSlip]);

  const liveOrbitalProb =
    liveData?.orbitalProbability ?? liveData?.macroProbability ?? 2.45;
  const liveStressMod =
    liveSeismicity?.stressModifierPct ??
    liveData?.metrics?.seismicStressModifierPct ??
    0;
  const liveUnifiedProb = clampProbability(liveOrbitalProb + liveStressMod);

  const metrics = useMemo(() => {
    if (preset === "today") {
      const risk = liveUnifiedProb;
      const ttf = liveData?.ttf ?? 86.2;
      const status = deriveHazardStatus(risk);
      const maxSlip = liveData?.metrics?.maxSlipMm ?? 0;

      const nisarEngine = findEngine(liveData?.multiEngine, (n) =>
        n.includes("nisar")
      );
      const s1Engine = findEngine(liveData?.multiEngine, (n) =>
        n.includes("sentinel")
      );

      const fallbackMetrics: TelemetryMetrics = {
        maxSlipMm: 0.09,
        scarpDelayMm: 25.86,
        sceneNoiseMm: 14.2,
        confidence: 82.2,
        temporalCreepMm: 1.44,
        seismicStressModifierPct: liveStressMod,
      };

      const fallbackAttribution: SensorAttribution = {
        nisarLband: 28.4,
        sentinelCband: 27.2,
        temporalHead: 44.4,
      };

      return {
        riskPct: risk,
        ttfDays: ttf,
        statusText:
          status === "NORMAL"
            ? "Nominal Baseline"
            : status === "ADVISORY"
            ? "Elevated Advisory"
            : "Critical Alert",
        statusColor: getHazardColor(risk),
        confidence: liveData?.metrics?.confidence ?? 82.2,
        explanation: buildPlainExplanation(status),
        nisarStatus: nisarEngine
          ? `${nisarEngine.status} (${nisarEngine.probability.toFixed(1)}%)`
          : "Pending sync",
        sentinelStatus: s1Engine
          ? `${s1Engine.status} (${s1Engine.probability.toFixed(1)}%)`
          : "Pending sync",
        slipMm: maxSlip,
        heatmapSrc: liveData?.mapAssets?.displacementHeatmap ?? null,
        multiEngine: liveData?.multiEngine ?? [],
        sensorAttribution: liveData?.sensorAttribution ?? fallbackAttribution,
        metricsPayload: liveData?.metrics ?? fallbackMetrics,
        sensorHealth: liveData?.sensorHealth,
      };
    }

    if (preset === "historical_2021") {
      const risk = 78.4;
      return {
        riskPct: risk,
        ttfDays: 4.2,
        statusText: "Pre-Rupture Acceleration",
        statusColor: getHazardColor(risk),
        confidence: 88.5,
        explanation:
          "Historical replay of the April 2021 M6.0 earthquake sequence in Assam. Standard C-band radar was attenuated by canopy foliage, while 4-channel NISAR L-band (V6) pierces the forest to detect +28.4 mm of deep fault slip.",
        nisarStatus: "CRITICAL (84.1%)",
        sentinelStatus: "NORMAL (14.2%)",
        slipMm: 28.4,
        heatmapSrc: null,
        multiEngine: [
          { engine: "TECTRA Consensus Suite (Meta v2)", probability: risk, status: deriveHazardStatus(risk) },
          { engine: "NISAR L-Band (V6)", probability: 84.1, status: deriveHazardStatus(84.1) },
          { engine: "Sentinel-1 C-Band (V4)", probability: 14.2, status: deriveHazardStatus(14.2) },
          { engine: "Temporal Sequence (GRU v4)", probability: 81.0, status: deriveHazardStatus(81.0) },
        ],
        sensorAttribution: {
          nisarLband: 55.0,
          sentinelCband: 10.0,
          temporalHead: 35.0,
        },
        metricsPayload: {
          maxSlipMm: 28.4,
          scarpDelayMm: 14.2,
          sceneNoiseMm: 16.4,
          confidence: 88.5,
          temporalCreepMm: 18.4,
          seismicStressModifierPct: 0,
        },
        sensorHealth: {
          nisarLive: true,
          sentinelLive: true,
          nisarGranule: "REPLAY_2021_ASSAM_M6_0",
          sentinelGranule: "REPLAY_2021_S1_CBAND",
        } satisfies SensorHealth,
      };
    }

    const risk = clampProbability(3.2 + simulatedSlip * 1.92);
    const ttf = Math.max(1.2, 86.2 - simulatedSlip * 1.7);
    const simTier = deriveHazardStatus(risk);

    const v6Sim = Math.min(99.5, 3.1 + simulatedSlip * 1.93);
    const v4Sim = Math.min(95.0, 1.3 + simulatedSlip * 1.82);
    const gruSim = Math.min(99.0, 2.1 + simulatedSlip * 1.95);

    // Smoothly shift attribution from calm balanced V6 consensus toward L-band + BiGRU v4
    // while strictly summing to 100.0% across the entire 0-50 mm slider range.
    const tNorm = Math.min(1, Math.max(0, simulatedSlip / 50));
    const rawNisar = 28.4 + tNorm * 24.6;
    const rawS1 = 27.2 - tNorm * 15.2;
    const rawTemp = 44.4 - tNorm * 9.4;
    const rawSum = rawNisar + rawS1 + rawTemp;
    const nisarW = Number(((rawNisar / rawSum) * 100).toFixed(1));
    const s1W = Number(((rawS1 / rawSum) * 100).toFixed(1));
    const tempW = Number((100 - nisarW - s1W).toFixed(1));

    return {
      riskPct: risk,
      ttfDays: parseFloat(ttf.toFixed(1)),
      statusText:
        simTier === "CRITICAL"
          ? "Critical Surge"
          : simTier === "ADVISORY"
          ? "Elevated Creep"
          : "Nominal Rest",
      statusColor: getHazardColor(risk),
      confidence: parseFloat(Math.min(94.0, 82.2 + simulatedSlip * 0.22).toFixed(1)),
      explanation:
        simTier === "CRITICAL"
          ? `Simulating severe fault displacement (+${simulatedSlip.toFixed(1)} mm). Deep crustal shear gradient exceeds elastic limits, triggering early warning.`
          : simTier === "ADVISORY"
          ? `Simulating moderate tectonic slip (+${simulatedSlip.toFixed(1)} mm). Accelerated creep detected along the Kopili boundary.`
          : "Baseline stress condition. Fault interface remains stable within normal elastic limits.",
      nisarStatus: `Tracking (${v6Sim.toFixed(1)}%)`,
      sentinelStatus: `Tracking (${v4Sim.toFixed(1)}%)`,
      slipMm: simulatedSlip,
      heatmapSrc: null,
      multiEngine: [
        { engine: "TECTRA Consensus Suite (Meta v2)", probability: risk, status: simTier },
        { engine: "NISAR L-Band (V6)", probability: parseFloat(v6Sim.toFixed(1)), status: deriveHazardStatus(v6Sim) },
        { engine: "Sentinel-1 C-Band (V4)", probability: parseFloat(v4Sim.toFixed(1)), status: deriveHazardStatus(v4Sim) },
        { engine: "Temporal Sequence (GRU v4)", probability: parseFloat(gruSim.toFixed(1)), status: deriveHazardStatus(gruSim) },
      ],
      sensorAttribution: {
        nisarLband: nisarW,
        sentinelCband: s1W,
        temporalHead: tempW,
      },
      metricsPayload: {
        maxSlipMm: simulatedSlip,
        scarpDelayMm: 25.86,
        sceneNoiseMm: 14.2,
        confidence: parseFloat(Math.min(94.0, 82.2 + simulatedSlip * 0.22).toFixed(1)),
        temporalCreepMm: parseFloat((1.44 + simulatedSlip * 0.36).toFixed(2)),
        seismicStressModifierPct: 0,
      },
      sensorHealth: {
        nisarLive: true,
        sentinelLive: true,
        nisarGranule: "SYNTHETIC_STRESS_INJECTION",
        sentinelGranule: "SYNTHETIC_STRESS_INJECTION",
      } satisfies SensorHealth,
    };
  }, [preset, simulatedSlip, liveData, liveStressMod, liveUnifiedProb]);

  const scenarioLabel =
    preset === "historical_2021"
      ? "SCENARIO REPLAY"
      : preset === "simulate"
      ? "SIMULATED STRESS"
      : undefined;

  const lastSyncedText = useMemo(() => {
    const raw = liveSeismicity?.fetchedAt ?? liveData?.timestamp ?? null;
    if (!raw) return "Assam–Meghalaya · Kopili Fault";
    const ms = Date.parse(raw);
    if (!Number.isFinite(ms)) return "Assam–Meghalaya · Kopili Fault";
    const istMs = ms + 5.5 * 3_600_000;
    const d = new Date(istMs);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `Kopili · Synced ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} IST`;
  }, [liveSeismicity?.fetchedAt, liveData?.timestamp]);

  const orbitalBadge =
    metrics.sensorHealth?.nisarLive && metrics.sensorHealth?.sentinelLive
      ? "V6 LIVE"
      : "SGP4";

  return (
    <>
      <div className="block lg:hidden">
        <MobileWorkbenchView
          activeData={liveData}
          activeOefForecast={activeOefForecast}
          seismicity={activeSeismicity}
          isLoadingSeismicity={isLoadingSeismicity}
          preset={preset}
          setPreset={setPreset}
          simSlipMm={simulatedSlip}
          setSimSlipMm={setSimulatedSlip}
          lastSyncedText={lastSyncedText}
          metrics={metrics}
          oefVerification={liveData?.oefVerification ?? null}
        />
      </div>

      <div className="hidden lg:block">
        <div className="relative min-h-screen bg-[#030508] text-zinc-100 flex flex-col font-sans selection:bg-[#00F0FF]/20 selection:text-white pb-16">
      <Starfield />
      <LandingNavbar />

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-8 pt-28">
        <MissionStatusBar
          statusText={metrics.statusText}
          statusColor={metrics.statusColor}
          riskPct={metrics.riskPct}
          ttfDays={metrics.ttfDays}
          confidence={metrics.confidence}
          preset={preset}
          onPresetChange={(p) => {
            setPreset(p);
            setSimulatedSlip(p === "historical_2021" ? 28.4 : 0);
          }}
          simulatedSlip={simulatedSlip}
          onSlipChange={setSimulatedSlip}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          events14d={activeSeismicity?.events14d ?? 0}
          orbitalBadge={orbitalBadge}
        />

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7">
                <RadarViewport
                  slipMm={metrics.slipMm}
                  isLiveBaseline={preset === "today"}
                  riskPct={metrics.riskPct}
                  recentEvents={activeSeismicity?.recentEvents ?? []}
                  showLiveEvents={preset === "today"}
                  spatialHotspots={
                    preset === "today" ? activeOefForecast?.spatialHotspots : undefined
                  }
                  realHeatmapSrc={
                    preset === "today"
                      ? liveData?.mapAssets?.displacementHeatmap ??
                        liveData?.heatmapUrl ??
                        null
                      : null
                  }
                />
              </div>

              <div className="lg:col-span-5">
                <PredictionDashboard
                  riskPct={metrics.riskPct}
                  statusColor={metrics.statusColor}
                  explanation={metrics.explanation}
                  metrics={metrics.metricsPayload}
                  telemetryHistory={liveData?.telemetryHistory ?? []}
                />
              </div>
            </div>

            <ShortTermForecastCard
              oefForecast={activeOefForecast}
              oefVerification={liveData?.oefVerification ?? null}
              scenarioLabel={scenarioLabel}
            />

            <CityShakingCard
              cities={activeOefForecast?.cityShaking}
              preset={preset}
            />
          </div>
        )}

        {/* TAB 2: SEISMICITY & DEPTH */}
        {activeTab === "seismicity" && (
          <div className="space-y-6">
            <ShortTermForecastCard
              oefForecast={activeOefForecast}
              oefVerification={liveData?.oefVerification ?? null}
              scenarioLabel={scenarioLabel}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-6">
                <RegionalSeismicityCard
                  seismicity={activeSeismicity}
                  oefForecast={activeOefForecast}
                  isLoading={isLoadingSeismicity && !activeSeismicity}
                />
              </div>

              <div className="lg:col-span-6">
                <CrustalDepthCard
                  recentEvents={preset === "today" ? activeSeismicity?.recentEvents ?? [] : []}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ORBITAL & GEODESY */}
        {activeTab === "orbital" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7">
                <PlateVelocityCard />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-5 h-full">
                <MultiEngineAuditCard
                  nisarStatus={metrics.nisarStatus}
                  sentinelStatus={metrics.sentinelStatus}
                  multiEngine={metrics.multiEngine}
                  sensorAttribution={metrics.sensorAttribution}
                />
                <TelemetrySyncCard
                  lastUpdated={liveData?.timestamp}
                  livePayload={liveData}
                  sensorHealth={metrics.sensorHealth}
                  cycleSeconds={235}
                />
              </div>
            </div>

            <SatellitePassCard />
          </div>
        )}

        {/* True Bottom Footer */}
        <footer className="mt-10 pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-zinc-500">
          <span>TECTRA Observatory · Kopili–Dauki–Shillong Plateau · Research Telemetry</span>
          <Link
            href="/"
            className="py-2 px-4 rounded-lg border border-white/[0.08] bg-[#070B12]/90 hover:bg-zinc-900 text-zinc-400 hover:text-white transition-colors backdrop-blur-md"
          >
            ← Return to Mission Narrative
          </Link>
        </footer>
      </main>
        </div>
      </div>
    </>
  );
}
