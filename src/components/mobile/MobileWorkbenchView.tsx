"use client";

import React, { useState } from "react";
import { Activity, Gauge, Radar, Waves } from "lucide-react";
import MobileOutlookTab from "@/components/mobile/MobileOutlookTab";
import MobileShakingTab from "@/components/mobile/MobileShakingTab";
import MobileQuakesTab from "@/components/mobile/MobileQuakesTab";
import MobileRadarTab from "@/components/mobile/MobileRadarTab";
import MobileInstallPrompt from "@/components/mobile/MobileInstallPrompt";
import type { PresetMode } from "@/components/workbench/ScenarioSelector";
import type {
  MultiEngineEntry,
  OefForecast,
  OefVerificationStats,
  RegionalSeismicity,
  SensorAttribution,
  TelemetryPayload,
} from "@/lib/telemetry-types";

type MobileTab = "outlook" | "shaking" | "quakes" | "radar";

interface MobileMetricsSummary {
  riskPct: number;
  ttfDays: number;
  statusText: string;
  statusColor: string;
  confidence: number;
  explanation: string;
  slipMm: number;
  heatmapSrc: string | null;
  multiEngine: MultiEngineEntry[];
  sensorAttribution: SensorAttribution;
}

interface MobileWorkbenchViewProps {
  activeData: TelemetryPayload | null;
  activeOefForecast: OefForecast | null;
  seismicity: RegionalSeismicity | null;
  isLoadingSeismicity?: boolean;
  preset: PresetMode;
  setPreset: (preset: PresetMode) => void;
  simSlipMm: number;
  setSimSlipMm: (slip: number) => void;
  lastSyncedText: string;
  metrics: MobileMetricsSummary;
  oefVerification: OefVerificationStats | null;
}

const TABS: Array<{ id: MobileTab; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }> = [
  { id: "outlook", label: "Outlook", icon: Gauge },
  { id: "shaking", label: "Shaking", icon: Waves },
  { id: "quakes", label: "Quakes", icon: Activity },
  { id: "radar", label: "Radar", icon: Radar },
];

export default function MobileWorkbenchView({
  activeData,
  activeOefForecast,
  seismicity,
  isLoadingSeismicity = false,
  preset,
  setPreset,
  simSlipMm,
  setSimSlipMm,
  lastSyncedText,
  metrics,
  oefVerification,
}: MobileWorkbenchViewProps) {
  const [activeTab, setActiveTab] = useState<MobileTab>("outlook");
  const [selectedCityId, setSelectedCityId] = useState<string>("guwahati");

  const syncTime = lastSyncedText.match(/(\d{2}:\d{2})/)?.[1] ?? null;

  const statusPill =
    preset === "historical_2021"
      ? {
          label: "2021 REPLAY",
          tail: "Kopili",
          dotColor: "#F59E0B",
          textColor: "#F59E0B",
          borderClass: "border-[#F59E0B]/30",
          bgClass: "bg-[#F59E0B]/[0.08]",
          pulse: false,
        }
      : preset === "simulate"
      ? {
          label: "STRESS SIM",
          tail: "Kopili",
          dotColor: "#FF2A36",
          textColor: "#FF2A36",
          borderClass: "border-[#FF2A36]/30",
          bgClass: "bg-[#FF2A36]/[0.08]",
          pulse: false,
        }
      : {
          label: "LIVE",
          tail: syncTime ? `Kopili ${syncTime}` : "Kopili",
          dotColor: "#00F0FF",
          textColor: "#00F0FF",
          borderClass: "border-[#00F0FF]/25",
          bgClass: "bg-[#00F0FF]/[0.06]",
          pulse: true,
        };

  const handleOpenCityShaking = (cityId: string) => {
    setSelectedCityId(cityId);
    setActiveTab("shaking");
  };

  return (
    <div className="min-h-screen bg-[#030508] text-zinc-100 pb-32 px-3.5 pt-3">
      <div className="max-w-[460px] mx-auto space-y-3.5">
      {/* A. Compact Mobile Header & Scenario Bar */}
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <img
            src="/tectra-horizontal-dark.png"
            alt="TECTRA"
            className="h-[1.625rem] w-auto object-contain shrink-0 pointer-events-none"
          />

          <span
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.625rem] font-mono whitespace-nowrap ${statusPill.borderClass} ${statusPill.bgClass}`}
          >
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusPill.pulse ? "animate-pulse" : ""}`}
              style={{ backgroundColor: statusPill.dotColor }}
            />
            <span className="font-semibold" style={{ color: statusPill.textColor }}>
              {statusPill.label}
            </span>
            <span className="text-zinc-500">·</span>
            <span className="text-zinc-400">{statusPill.tail}</span>
          </span>
        </div>

        {/* Slim Mode Switcher */}
        <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-0.5 grid grid-cols-3 gap-0.5">
          {(
            [
              { id: "today", label: "Live" },
              { id: "historical_2021", label: "2021 M6.0" },
              { id: "simulate", label: "Stress Test" },
            ] as const
          ).map((item) => {
            const active = preset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPreset(item.id);
                  setSimSlipMm(item.id === "historical_2021" ? 28.4 : 0);
                }}
                className={`h-8 px-1.5 rounded-md text-[0.6875rem] font-mono transition-colors whitespace-nowrap ${
                  active
                    ? "bg-white/[0.11] text-white font-medium"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Conditional Compact Touch Slip Slider (0-35 mm) */}
        {preset === "simulate" && (
          <div className="rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-3 space-y-2">
            <div className="flex items-center justify-between text-[0.6875rem] font-mono">
              <span className="text-zinc-400">Simulated Fault Slip</span>
              <span className="text-white font-semibold tabular-nums">
                {Math.min(35, simSlipMm).toFixed(1)} mm
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              step={0.5}
              value={Math.min(35, simSlipMm)}
              onChange={(e) => setSimSlipMm(parseFloat(e.target.value))}
              aria-label="Simulated fault slip in millimeters"
              className="w-full accent-[#FF2A36] cursor-pointer"
            />
          </div>
        )}
      </header>

      {/* Static Primary 4-Tab Navigation Bar */}
      <div
        role="tablist"
        aria-label="Mobile workbench sections"
        className="rounded-xl border border-white/12 bg-zinc-950/90 backdrop-blur-md p-1 grid grid-cols-4 gap-1"
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg transition-colors whitespace-nowrap ${
                isActive
                  ? "bg-white/[0.08] text-white"
                  : "text-zinc-400 active:bg-white/[0.04]"
              }`}
            >
              <Icon className="w-[0.8125rem] h-[0.8125rem]" strokeWidth={isActive ? 2.2 : 1.75} />
              <span className="text-[0.6875rem] font-medium leading-none">{label}</span>
              <span
                aria-hidden="true"
                className={`h-[2px] w-6 rounded-full mt-0.5 transition-opacity ${
                  isActive ? "bg-[#00F0FF] opacity-100" : "opacity-0"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <MobileInstallPrompt />

      {activeTab === "outlook" && (
        <MobileOutlookTab
          riskPct={metrics.riskPct}
          statusText={metrics.statusText}
          statusColor={metrics.statusColor}
          explanation={metrics.explanation}
          confidence={metrics.confidence}
          ttfDays={metrics.ttfDays}
          multiEngine={metrics.multiEngine}
          sensorAttribution={metrics.sensorAttribution}
          oefForecast={activeOefForecast}
          oefVerification={oefVerification}
          onSelectCity={handleOpenCityShaking}
        />
      )}

      {activeTab === "shaking" && (
        <MobileShakingTab
          cities={activeOefForecast?.cityShaking}
          selectedCityId={selectedCityId}
          onSelectCityId={setSelectedCityId}
        />
      )}

      {activeTab === "quakes" && (
        <MobileQuakesTab
          seismicity={seismicity}
          oefForecast={activeOefForecast}
          isLoading={isLoadingSeismicity}
        />
      )}

      {activeTab === "radar" && (
        <MobileRadarTab
          slipMm={metrics.slipMm}
          riskPct={metrics.riskPct}
          isLiveBaseline={preset === "today"}
          realHeatmapSrc={
            preset === "today"
              ? activeData?.mapAssets?.displacementHeatmap ??
                activeData?.heatmapUrl ??
                null
              : null
          }
          recentEvents={seismicity?.recentEvents ?? []}
          spatialHotspots={
            preset === "today" ? activeOefForecast?.spatialHotspots : undefined
          }
        />
      )}
      </div>
    </div>
  );
}
