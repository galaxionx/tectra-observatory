"use client";

import React, { useState } from "react";

type BandMode = "optical" | "cband" | "lband";

interface BandConfig {
  name: string;
  wavelength: string;
  frequency: string;
  penetration: string;
  coherence: string;
  color: string;
  behavior: string;
  rayDepth: number; // Percentage into canopy (0 to 100)
}

const BANDS: Record<BandMode, BandConfig> = {
  optical: {
    name: "Visible Optical",
    wavelength: "0.5 µm",
    frequency: "600 THz",
    penetration: "0% (Leaf Surface Only)",
    coherence: "N/A (Cloud Sensitive)",
    color: "#10B981",
    behavior: "Reflects off upper forest crown. Zero bedrock observation capability.",
    rayDepth: 22,
  },
  cband: {
    name: "Sentinel-1 C-Band",
    wavelength: "5.55 cm",
    frequency: "5.405 GHz",
    penetration: "15% (Volume Scattering)",
    coherence: "γ ≈ 0.32 (Monsoon Loss)",
    color: "#F59E0B",
    behavior: "Scatters in dense leaves and rainwater droplets. Phase coherence breaks in monsoon.",
    rayDepth: 48,
  },
  lband: {
    name: "NISAR L-Band",
    wavelength: "24.0 cm",
    frequency: "1.25 GHz",
    penetration: "94% (Bedrock Reflection)",
    coherence: "γ > 0.78 (Stable All Season)",
    color: "#00F0FF",
    behavior: "Microwaves slice cleanly through dense canopy, returning true crustal displacement.",
    rayDepth: 96,
  },
};

export default function CanopyPenetrationVisualizer() {
  const [activeBand, setActiveBand] = useState<BandMode>("lband");
  const band = BANDS[activeBand];

  return (
    <div className="w-full max-w-xl mx-auto rounded-2xl border border-[#192233] bg-[#070B12]/85 backdrop-blur-xl p-5 sm:p-6 shadow-[0_15px_35px_rgba(0,0,0,0.6)]">
      {/* Header Selector */}
      <div className="flex items-center justify-between gap-2 mb-5">
        <span className="font-mono text-[10px] tracking-widest text-[#8A99AD] uppercase">
          Microwave Penetration Physics
        </span>
        <div className="flex p-0.5 rounded-lg bg-[#030508] border border-white/10">
          {(["optical", "cband", "lband"] as BandMode[]).map((b) => (
            <button
              key={b}
              onClick={() => setActiveBand(b)}
              className={`px-3 py-1 rounded-md text-[11px] font-mono font-medium transition-all ${
                activeBand === b
                  ? "bg-[#192233] text-white shadow-sm"
                  : "text-[#8A99AD] hover:text-white"
              }`}
            >
              {b === "optical" ? "Optical" : b === "cband" ? "C-Band" : "L-Band"}
            </button>
          ))}
        </div>
      </div>

      {/* Physics Cross-Section Graphic */}
      <div className="relative h-44 rounded-xl border border-white/5 bg-[#030508]/80 overflow-hidden mb-5 flex flex-col justify-between p-3 font-mono text-[10px]">
        {/* Layer 1: Orbit / Satellite Pulse */}
        <div className="flex items-center justify-between text-[#8A99AD] z-10">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: band.color }} />
            Orbit // {band.wavelength} Wavefront
          </span>
          <span className="text-white/60">λ = {band.wavelength}</span>
        </div>

        {/* Animated Microwave Beam */}
        <div
          className="absolute left-1/2 top-4 w-1 -translate-x-1/2 rounded-full transition-all duration-700 ease-out"
          style={{
            height: `${band.rayDepth}%`,
            background: `linear-gradient(to bottom, ${band.color}, transparent)`,
            boxShadow: `0 0 12px ${band.color}`,
          }}
        />

        {/* Layer 2: Subtropical Canopy Foliage */}
        <div className="relative z-10 rounded-lg p-2 bg-[#061910]/70 border border-[#10B981]/20 text-[#10B981] my-auto">
          <div className="flex justify-between">
            <span>Meghalaya Wet Subtropical Forest Canopy</span>
            <span>h ≈ 28 m</span>
          </div>
        </div>

        {/* Layer 3: Locked Bedrock Crust */}
        <div className="relative z-10 rounded-lg p-2 bg-[#120808]/70 border border-[#FF2A36]/30 text-[#FF2A36] flex justify-between">
          <span>Locked Bedrock Fault Interface (Dauki / Kopili)</span>
          <span>True Phase Return</span>
        </div>
      </div>

      {/* Live Readout Cards */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="p-2.5 rounded-lg bg-[#030508]/60 border border-white/5 font-mono">
          <div className="text-[10px] text-[#8A99AD] uppercase">Crustal Penetration</div>
          <div className="text-sm font-bold text-white mt-0.5">{band.penetration}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#030508]/60 border border-white/5 font-mono">
          <div className="text-[10px] text-[#8A99AD] uppercase">Phase Coherence</div>
          <div className="text-sm font-bold mt-0.5" style={{ color: band.color }}>
            {band.coherence}
          </div>
        </div>
      </div>

      <p className="text-xs text-[#8A99AD] font-sans leading-relaxed">
        {band.behavior}
      </p>
    </div>
  );
}