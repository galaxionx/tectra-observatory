"use client";

import React from "react";
import { GlowCard } from "@/components/ui/glow-card";
import { Radio, Waves, Cpu, ArrowUpRight } from "lucide-react";
import Link from "next/link";

export default function LandingCapabilities() {
  return (
    <section id="capabilities" className="relative py-28 px-6 max-w-7xl mx-auto border-t border-[#192233]/40 z-20">
      {/* Soft Ambient Radial Backdrop */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-[#00F0FF]/5 via-transparent to-transparent blur-[120px] pointer-events-none rounded-full" />

      <div className="text-center max-w-3xl mx-auto mb-16 space-y-3 relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#070B12] border border-[#192233] text-xs font-mono text-[#8A99AD] shadow-md">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF]" />
          <span>Core Technological Pillars</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-bold font-display tracking-tight text-white">
          Engineered for Deep Crustal Vision
        </h2>
        <p className="text-sm sm:text-base text-[#8A99AD] font-sans">
          Moving beyond flat maps: combining orbital L-band microwave physics, interferometric strain analysis, and deep-learning dislocation models.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 justify-items-center relative z-10">
        {/* Card 1: Sub-Canopy Penetration */}
        <GlowCard glowColor="blue" customSize className="w-full h-[380px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#00F0FF]/10 border border-[#00F0FF]/30 flex items-center justify-center text-[#00F0FF] mb-6">
              <Radio className="w-5 h-5" />
            </div>
            <div className="text-[10px] font-mono text-[#00F0FF] uppercase tracking-wider mb-1">
              Microwave Wavelength λ = 24 cm
            </div>
            <h3 className="text-xl font-bold text-white font-sans mb-3">
              Sub-Canopy Penetration
            </h3>
            <p className="text-xs text-[#8A99AD] leading-relaxed font-sans">
              Sentinel-1C/D C-band (6-day dual constellation) decorrelates in dense subtropical vegetation. NISAR Validated L-band (L2 GUNW V1) pulses pierce directly through Northeast India’s thick rainforest canopy to track bedrock motion.
            </p>
          </div>

          <div className="border-t border-[#192233] pt-4 flex items-center justify-between text-[11px] font-mono text-[#8A99AD]">
            <span>Canopy Coherence (γ)</span>
            <span className="text-[#10B981] font-bold">&gt; 0.78 Verified</span>
          </div>
        </GlowCard>

        {/* Card 2: Millimeter InSAR Fringes */}
        <GlowCard glowColor="red" customSize className="w-full h-[380px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#FF2A36]/10 border border-[#FF2A36]/30 flex items-center justify-center text-[#FF2A36] mb-6">
              <Waves className="w-5 h-5" />
            </div>
            <div className="text-[10px] font-mono text-[#FF2A36] uppercase tracking-wider mb-1">
              Phase Gradient (|∇φ|)
            </div>
            <h3 className="text-xl font-bold text-white font-sans mb-3">
              Millimeter Strain InSAR
            </h3>
            <p className="text-xs text-[#8A99AD] leading-relaxed font-sans">
              Interferometric phase cycles translated into calibrated spatial strain gradients. Directly pinpoints fault locking and shear stress along the active Kopili-Dauki fault corridor.
            </p>
          </div>

          <div className="border-t border-[#192233] pt-4 flex items-center justify-between text-[11px] font-mono text-[#8A99AD]">
            <span>Displacement Limit</span>
            <span className="text-[#FF2A36] font-bold">±1.4 mm Precision</span>
          </div>
        </GlowCard>

        {/* Card 3: Dual AI & cGPS Consensus */}
        <GlowCard glowColor="green" customSize className="w-full h-[380px]">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#10B981]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981] mb-6">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="text-[10px] font-mono text-[#10B981] uppercase tracking-wider mb-1">
              Dual ONNX Execution
            </div>
            <h3 className="text-xl font-bold text-white font-sans mb-3">
              Deep Inversion Intelligence
            </h3>
            <p className="text-xs text-[#8A99AD] leading-relaxed font-sans">
              TECTRA V6 (4-channel NISAR L-band with GLO-30 DEM slope), companion V4 (Sentinel-1C/D), Continuous-Time BiGRU v4, and Native-Masked Meta-Learner v2 fuse live micro-seismicity (NCS-India · EMSC · USGS) with 16 GNSS ground stations.
            </p>
          </div>

          <div className="border-t border-[#192233] pt-4 flex items-center justify-between text-[11px] font-mono text-[#8A99AD]">
            <span>Model Latency</span>
            <span className="text-white font-bold">1.49 ms / Frame</span>
          </div>
        </GlowCard>
      </div>

      {/* View Full Architecture & Capabilities CTA */}
      <div className="mt-16 text-center relative z-10 flex flex-col sm:flex-row items-center justify-center gap-4">
        <Link
          href="/capabilities"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#070B12] hover:bg-[#0E1522] border border-[#192233] hover:border-[#00F0FF] text-white font-mono text-xs transition-all shadow-xl group"
        >
          <span>Explore Full Technical Capabilities</span>
          <ArrowUpRight className="w-4 h-4 text-[#00F0FF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </Link>
      </div>
    </section>
  );
}