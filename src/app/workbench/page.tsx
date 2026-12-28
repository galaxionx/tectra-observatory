"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import LandingNavbar from "@/components/landing/LandingNavbar";
import Starfield from "@/components/workbench/Starfield";
import MissionStatusBar from "@/components/workbench/MissionStatusBar";
import ScenarioSelector, { PresetMode } from "@/components/workbench/ScenarioSelector";
import RadarViewport from "@/components/workbench/RadarViewport";
import PredictionDashboard from "@/components/workbench/PredictionDashboard";
import PlateVelocityCard from "@/components/workbench/PlateVelocityCard";
import RegionalSeismicityCard from "@/components/workbench/RegionalSeismicityCard";
import CrustalDepthCard from "@/components/workbench/CrustalDepthCard";
import SatellitePassCard from "@/components/workbench/SatellitePassCard";
import TelemetrySyncCard from "@/components/workbench/TelemetrySyncCard";
import {
  clampProbability,
  deriveHazardStatus,
  getHazardColor,
  type MultiEngineEntry,
  type RegionalSeismicity,
  type SensorAttribution,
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

  const liveOrbitalProb =
    liveData?.orbitalProbability ?? liveData?.macroProbability ?? 4.0;
  const liveStressMod =
    liveSeismicity?.stressModifierPct ??
    liveData?.metrics?.seismicStressModifierPct ??
    0;
  const liveUnifiedProb = clampProbability(liveOrbitalProb + liveStressMod);

  const metrics = useMemo(() => {
    if (preset === "today") {
      const risk = liveUnifiedProb;
      const ttf = liveData?.ttf ?? 52.8;
      const status = deriveHazardStatus(risk);
      const maxSlip = liveData?.metrics?.maxSlipMm ?? 0;

      const nisarEngine = findEngine(liveData?.multiEngine, (n) =>
        n.includes("nisar")
      );
      const s1Engine = findEngine(liveData?.multiEngine, (n) =>
        n.includes("sentinel")
      );

      const fallbackMetrics: TelemetryMetrics = {
        maxSlipMm: 0,
        scarpDelayMm: 0,
        sceneNoiseMm: 0,
        confidence: 52.3,
        temporalCreepMm: 0.82,
        seismicStressModifierPct: liveStressMod,
      };

      const fallbackAttribution: SensorAttribution = {
        nisarLband: 0.0,
        sentinelCband: 99.7,
        temporalHead: 0.3,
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
        confidence: liveData?.metrics?.confidence ?? 52.3,
        explanation: buildPlainExplanation(status),
        nisarStatus: nisarEngine
          ? `${nisarEngine.status} (${nisarEngine.probability.toFixed(1)}%)`
          : "Pending sync",
        sentinelStatus: s1Engine
          ? `${s1Engine.status} (${s1Engine.probability.toFixed(1)}%)`
          : "Pending sync",
        slipMm: maxSlip,
        heatmapSrc: liveData?.mapAssets?.displacementHeatmap ?? null,
        amplitudeSrc: liveData?.mapAssets?.sarAmplitude ?? null,
        multiEngine: liveData?.multiEngine ?? [],
        sensorAttribution: liveData?.sensorAttribution ?? fallbackAttribution,
        metricsPayload: liveData?.metrics ?? fallbackMetrics,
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
          "Historical replay of the April 2021 M6.0 earthquake sequence in Assam. Standard C-band radar was blinded by canopy foliage, but NISAR L-band penetrates the trees to detect +28 mm of deep fault slip.",
        nisarStatus: "CRITICAL (84.1%)",
        sentinelStatus: "NORMAL (14.2%)",
        slipMm: 28.4,
        heatmapSrc: null,
        amplitudeSrc: null,
        multiEngine: [
          { engine: "TECTRA Consensus Suite", probability: risk, status: deriveHazardStatus(risk) },
          { engine: "NISAR L-Band (V5)", probability: 84.1, status: deriveHazardStatus(84.1) },
          { engine: "Sentinel-1 C-Band (V4)", probability: 14.2, status: deriveHazardStatus(14.2) },
          { engine: "Temporal GRU Head (S1)", probability: 81.0, status: deriveHazardStatus(81.0) },
        ],
        sensorAttribution: {
          nisarLband: 65.0,
          sentinelCband: 5.0,
          temporalHead: 30.0,
        },
        metricsPayload: {
          maxSlipMm: 28.4,
          scarpDelayMm: 14.2,
          sceneNoiseMm: 18.0,
          confidence: 88.5,
          temporalCreepMm: 18.4,
          seismicStressModifierPct: 0,
        },
      };
    }

    const risk = clampProbability(4.0 + simulatedSlip * 1.91);
    const ttf = Math.max(1.2, 52.8 - simulatedSlip * 1.15);
    const simTier = deriveHazardStatus(risk);

    const v5Sim = Math.min(99.8, 28.0 + simulatedSlip * 1.45);
    const v4Sim = Math.min(95.0, 0.5 + simulatedSlip * 1.8);
    const sub1Sim = Math.min(99.0, simulatedSlip * 2.1);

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
      confidence: parseFloat(Math.min(94.0, 52.3 + simulatedSlip * 0.8).toFixed(1)),
      explanation:
        simTier === "CRITICAL"
          ? `Simulating severe fault displacement (+${simulatedSlip.toFixed(1)} mm). Deep crustal shear gradient exceeds elastic limits, triggering early warning.`
          : simTier === "ADVISORY"
          ? `Simulating moderate tectonic slip (+${simulatedSlip.toFixed(1)} mm). Accelerated creep detected along the Kopili boundary.`
          : "Baseline stress condition. Fault interface remains stable within normal elastic limits.",
      nisarStatus: `Tracking (${v5Sim.toFixed(1)}%)`,
      sentinelStatus: `Tracking (${v4Sim.toFixed(1)}%)`,
      slipMm: simulatedSlip,
      heatmapSrc: null,
      amplitudeSrc: null,
      multiEngine: [
        { engine: "TECTRA Consensus Suite", probability: risk, status: simTier },
        { engine: "NISAR L-Band (V5)", probability: parseFloat(v5Sim.toFixed(1)), status: deriveHazardStatus(v5Sim) },
        { engine: "Sentinel-1 C-Band (V4)", probability: parseFloat(v4Sim.toFixed(1)), status: deriveHazardStatus(v4Sim) },
        { engine: "Temporal GRU Head (S1)", probability: parseFloat(sub1Sim.toFixed(1)), status: deriveHazardStatus(sub1Sim) },
      ],
      sensorAttribution: {
        nisarLband: parseFloat(Math.min(50.0, simulatedSlip * 1.0).toFixed(1)),
        sentinelCband: parseFloat(Math.max(10.0, 99.7 - simulatedSlip * 1.8).toFixed(1)),
        temporalHead: parseFloat(Math.min(40.0, 0.3 + simulatedSlip * 0.8).toFixed(1)),
      },
      metricsPayload: {
        maxSlipMm: simulatedSlip,
        scarpDelayMm: 91.53,
        sceneNoiseMm: 78.86,
        confidence: parseFloat(Math.min(94.0, 52.3 + simulatedSlip * 0.8).toFixed(1)),
        temporalCreepMm: parseFloat((0.82 + simulatedSlip * 0.4).toFixed(2)),
        seismicStressModifierPct: 0,
      },
    };
  }, [preset, simulatedSlip, liveData, liveStressMod, liveUnifiedProb]);

  return (
    <div className="relative min-h-screen bg-[#030508] text-zinc-100 flex flex-col font-sans selection:bg-[#00F0FF]/20 selection:text-white pb-20">
      <Starfield />
      <LandingNavbar />

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28">
        <MissionStatusBar
          statusText={metrics.statusText}
          statusColor={metrics.statusColor}
          riskPct={metrics.riskPct}
          ttfDays={metrics.ttfDays}
          confidence={metrics.confidence}
        />

        <ScenarioSelector
          preset={preset}
          onPresetChange={(p) => {
            setPreset(p);
            if (p === "today") setSimulatedSlip(0);
            if (p === "historical_2021") setSimulatedSlip(28.4);
          }}
          simulatedSlip={simulatedSlip}
          onSlipChange={setSimulatedSlip}
        />

        {/* BALANCED PRIMARY GRID: RADAR + CONTINENTAL DRIFT ON LEFT, DASHBOARD + TELEMETRY SYNC ON RIGHT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (col-span-7) */}
          <div className="lg:col-span-7 space-y-6">
            <RadarViewport
              slipMm={metrics.slipMm}
              isLiveBaseline={preset === "today"}
              riskPct={metrics.riskPct}
              realHeatmapSrc={
                preset === "today"
                  ? liveData?.mapAssets?.displacementHeatmap ??
                    liveData?.heatmapUrl ??
                    null
                  : null
              }
            />
            <PlateVelocityCard />
          </div>

          {/* Right Column (col-span-5) */}
          <div className="lg:col-span-5 space-y-4">
            <PredictionDashboard
              riskPct={metrics.riskPct}
              statusColor={metrics.statusColor}
              explanation={metrics.explanation}
              nisarStatus={metrics.nisarStatus}
              sentinelStatus={metrics.sentinelStatus}
              multiEngine={metrics.multiEngine}
              sensorAttribution={metrics.sensorAttribution}
              metrics={metrics.metricsPayload}
            />

            <TelemetrySyncCard
              lastUpdated={liveData?.timestamp}
              livePayload={liveData}
              cycleSeconds={235}
            />

            <Link
              href="/"
              className="py-2.5 px-4 rounded-lg border border-white/[0.08] bg-[#070B12]/90 hover:bg-zinc-900 text-center font-mono text-xs text-zinc-400 hover:text-white transition-colors block backdrop-blur-md"
            >
              ← Return to Mission Narrative
            </Link>
          </div>
        </div>

        {/* FULL-WIDTH LIVE EARTHQUAKE MONITOR */}
        <div className="mt-8">
          <RegionalSeismicityCard
            seismicity={activeSeismicity}
            isLoading={isLoadingSeismicity && !activeSeismicity}
          />
        </div>

        {/* SECONDARY ROW: VERTICAL CRUSTAL SLICER & SATELLITE ORBITAL TRACKER */}
        <div className="mt-8 pt-6 border-t border-white/[0.08] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider">
                DEEP LITHOSPHERE &amp; ORBITAL TELEMETRY
              </div>
              <h2 className="text-lg font-medium text-white tracking-tight">
                Subsurface Rock Stratigraphy &amp; Satellite Orbits
              </h2>
            </div>
            <div className="text-[11px] font-mono text-zinc-500 hidden sm:block">
              Interactive 20 km Depth &amp; Swath Diagnostics
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <CrustalDepthCard slipMm={metrics.slipMm} riskPct={metrics.riskPct} />
            <SatellitePassCard />
          </div>
        </div>
      </main>
    </div>
  );
}
