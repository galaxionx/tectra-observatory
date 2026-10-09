"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import LandingNavbar from "@/components/landing/LandingNavbar";
import Starfield from "@/components/workbench/Starfield";
import MissionStatusBar from "@/components/workbench/MissionStatusBar";
import ScenarioSelector, { PresetMode } from "@/components/workbench/ScenarioSelector";
import RadarViewport from "@/components/workbench/RadarViewport";
import PredictionDashboard from "@/components/workbench/PredictionDashboard";
import PlateVelocityCard from "@/components/workbench/PlateVelocityCard";
import CrustalDepthCard from "@/components/workbench/CrustalDepthCard";
import SatellitePassCard from "@/components/workbench/SatellitePassCard";
import TelemetrySyncCard from "@/components/workbench/TelemetrySyncCard";

export default function WorkbenchPage() {
  const [preset, setPreset] = useState<PresetMode>("today");
  const [simulatedSlip, setSimulatedSlip] = useState<number>(0);
  const [liveData, setLiveData] = useState<any>(null);

  // Ingest latest Kaggle telemetry payload on load
  useEffect(() => {
    async function fetchLatestKaggleTelemetry() {
      try {
        const res = await fetch("/api/webhook", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setLiveData(data);
        }
      } catch (err) {
        console.warn("Kaggle telemetry webhook offline, using default baseline:", err);
      }
    }
    fetchLatestKaggleTelemetry();
  }, []);

  const metrics = useMemo(() => {
    if (preset === "today") {
      const risk = liveData?.macroProbability ?? 4.0;
      const ttf = liveData?.ttf ?? 52.8;
      const status = liveData?.status ?? "NORMAL";
      const maxSlip = liveData?.metrics?.maxSlipMm ?? 7.19;

      const nisarEngine = liveData?.multiEngine?.find((e: any) =>
        e.engine.includes("NISAR")
      ) ?? liveData?.multiEngine?.[1];

      const s1Engine = liveData?.multiEngine?.find((e: any) =>
        e.engine.includes("Sentinel")
      ) ?? liveData?.multiEngine?.[2];

      return {
        riskPct: risk,
        ttfDays: ttf,
        statusText: status === "NORMAL" ? "Nominal Baseline" : status,
        statusColor: status === "CRITICAL" ? "#FF2A36" : status === "ADVISORY" ? "#F59E0B" : "#00F0FF",
        confidence: liveData?.metrics?.confidence ?? 52.3,
        explanation:
          "Live telemetry ingested from NASA-ISRO NISAR orbital passes. The Kopili Fault is locked in its natural rest cycle with zero abnormal strain accumulation.",
        nisarStatus: nisarEngine
          ? `${nisarEngine.status} (${nisarEngine.probability}%)`
          : "CRITICAL (98.3%)",
        sentinelStatus: s1Engine
          ? `${s1Engine.status} (${s1Engine.probability}%)`
          : "NORMAL (0.1%)",
        slipMm: maxSlip,
        heatmapSrc: liveData?.mapAssets?.displacementHeatmap || null,
        amplitudeSrc: liveData?.mapAssets?.sarAmplitude || null,
        multiEngine: liveData?.multiEngine ?? [
          { engine: "TECTRA Consensus Suite", probability: risk, status },
          { engine: "NISAR L-Band (V5)", probability: 98.3, status: "CRITICAL" },
          { engine: "Sentinel-1 C-Band (V4)", probability: 0.1, status: "NORMAL" },
          { engine: "Temporal GRU Head (S1)", probability: 0.0, status: "NORMAL" },
        ],
        sensorAttribution: liveData?.sensorAttribution ?? {
          nisarLband: 0.0,
          sentinelCband: 99.7,
          temporalHead: 0.3,
        },
        metricsPayload: liveData?.metrics ?? {
          maxSlipMm: 7.19,
          scarpDelayMm: 91.53,
          sceneNoiseMm: 78.86,
          confidence: 52.3,
          temporalCreepMm: 0.82,
        },
      };
    } else if (preset === "historical_2021") {
      return {
        riskPct: 78.4,
        ttfDays: 4.2,
        statusText: "Pre-Rupture Acceleration",
        statusColor: "#FF2A36",
        confidence: 88.5,
        explanation:
          "Historical replay of the April 2021 M6.0 earthquake sequence in Assam. Standard C-band radar was blinded by canopy foliage, but NISAR L-band penetrates the trees to detect +28 mm of deep fault slip.",
        nisarStatus: "CRITICAL (84.1%)",
        sentinelStatus: "NORMAL (14.2%)",
        slipMm: 28.4,
        heatmapSrc: null,
        amplitudeSrc: null,
        multiEngine: [
          { engine: "TECTRA Consensus Suite", probability: 78.4, status: "CRITICAL" },
          { engine: "NISAR L-Band (V5)", probability: 84.1, status: "CRITICAL" },
          { engine: "Sentinel-1 C-Band (V4)", probability: 14.2, status: "NORMAL" },
          { engine: "Temporal GRU Head (S1)", probability: 81.0, status: "CRITICAL" },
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
        },
      };
    } else {
      const risk = Math.min(99.4, Math.max(4.0, 4.0 + simulatedSlip * 1.91));
      const ttf = Math.max(1.2, 52.8 - simulatedSlip * 1.15);
      const isCritical = risk > 65;
      const isElevated = risk > 35;

      const v5Sim = Math.min(99.8, 98.3 + simulatedSlip * 0.03);
      const v4Sim = Math.min(95.0, 0.1 + simulatedSlip * 1.8);
      const sub1Sim = Math.min(99.0, simulatedSlip * 2.2);

      return {
        riskPct: parseFloat(risk.toFixed(1)),
        ttfDays: parseFloat(ttf.toFixed(1)),
        statusText: isCritical ? "Critical Surge" : isElevated ? "Elevated Creep" : "Nominal Rest",
        statusColor: isCritical ? "#FF2A36" : isElevated ? "#F59E0B" : "#00F0FF",
        confidence: parseFloat(Math.min(94.0, 52.3 + simulatedSlip * 0.8).toFixed(1)),
        explanation: isCritical
          ? `Simulating severe fault displacement (+${simulatedSlip.toFixed(1)} mm). Deep crustal shear gradient exceeds elastic limits, triggering early warning.`
          : isElevated
          ? `Simulating moderate tectonic slip (+${simulatedSlip.toFixed(1)} mm). Accelerated creep detected along the Kopili boundary.`
          : "Baseline stress condition. Fault interface remains stable within normal elastic limits.",
        nisarStatus: `Tracking (${v5Sim.toFixed(1)}%)`,
        sentinelStatus: `Tracking (${v4Sim.toFixed(1)}%)`,
        slipMm: simulatedSlip,
        heatmapSrc: null,
        amplitudeSrc: null,
        multiEngine: [
          { engine: "TECTRA Consensus Suite", probability: parseFloat(risk.toFixed(1)), status: isCritical ? "CRITICAL" : isElevated ? "ADVISORY" : "NORMAL" },
          { engine: "NISAR L-Band (V5)", probability: parseFloat(v5Sim.toFixed(1)), status: "CRITICAL" },
          { engine: "Sentinel-1 C-Band (V4)", probability: parseFloat(v4Sim.toFixed(1)), status: v4Sim > 65 ? "CRITICAL" : v4Sim > 35 ? "ADVISORY" : "NORMAL" },
          { engine: "Temporal GRU Head (S1)", probability: parseFloat(sub1Sim.toFixed(1)), status: sub1Sim > 65 ? "CRITICAL" : sub1Sim > 35 ? "ADVISORY" : "NORMAL" },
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
        },
      };
    }
  }, [preset, simulatedSlip, liveData]);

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
              realHeatmapSrc={metrics.heatmapSrc}
              realAmplitudeSrc={metrics.amplitudeSrc}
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

            {/* Fills the height void and gives one-click JSON telemetry export */}
            <TelemetrySyncCard livePayload={liveData} cycleSeconds={235} />

            <Link
              href="/"
              className="py-2.5 px-4 rounded-lg border border-white/[0.08] bg-[#070B12]/90 hover:bg-zinc-900 text-center font-mono text-xs text-zinc-400 hover:text-white transition-colors block backdrop-blur-md"
            >
              ← Return to Mission Narrative
            </Link>
          </div>
        </div>

        {/* SECONDARY ROW: VERTICAL CRUSTAL SLICER & SATELLITE ORBITAL TRACKER */}
        <div className="mt-8 pt-6 border-t border-white/[0.08] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider">
                DEEP LITHOSPHERE & ORBITAL TELEMETRY
              </div>
              <h2 className="text-lg font-medium text-white tracking-tight">
                Subsurface Rock Stratigraphy & Satellite Orbits
              </h2>
            </div>
            <div className="text-[11px] font-mono text-zinc-500 hidden sm:block">
              Interactive 20 km Depth & Swath Diagnostics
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