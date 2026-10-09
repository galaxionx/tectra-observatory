"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Satellite, ShieldCheck, Sparkles, Waves } from "lucide-react";

export default function LandingHero() {
  return (
    <section className="relative pt-20 pb-16 px-6 overflow-hidden border-b border-[#192233]/50">
      {/* Background Radial Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[350px] bg-gradient-to-tr from-[#FF2A36]/10 to-[#00F0FF]/10 blur-[130px] pointer-events-none rounded-full" />

      <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
        {/* Challenge & Mission Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#070B12] border border-[#192233] text-xs font-mono text-[#8A99AD] shadow-md">
          <span className="w-2 h-2 rounded-full bg-[#FF2A36] animate-pulse" />
          <span className="text-white font-medium">NASA Space Apps 2026</span>
          <span className="text-[#192233]">|</span>
          <span className="text-[#00F0FF] flex items-center gap-1">
            <Waves className="w-3 h-3" /> Dancing with the SARs
          </span>
        </div>

        {/* Main Headline & Selected Catchphrase A */}
        <div className="space-y-3">
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white font-sans">
            Seeing through the crust. <br />
            <span className="bg-gradient-to-r from-[#00F0FF] via-[#E2E8F0] to-[#FF2A36] bg-clip-text text-transparent">
              Dancing with the SARs.
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-[#8A99AD] font-sans leading-relaxed">
            Raw Synthetic Aperture Radar from orbit is complex, dense, and difficult to parse.
            <strong className="text-white font-medium"> TECTRA</strong> demystifies NASA–ISRO NISAR L-band microwaves, transforming petabytes of interferometric phase cycles into an intuitive, millimeter-scale tectonic observatory.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2 font-mono">
          <Link
            href="/workbench"
            className="px-6 py-3 rounded-xl bg-[#FF2A36] hover:bg-[#E01E2A] text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-[0_0_30px_rgba(255,42,54,0.4)]"
          >
            <span>Open Radar Workbench</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="#radar"
            className="px-6 py-3 rounded-xl bg-[#070B12] hover:bg-[#0E1522] border border-[#192233] text-[#8A99AD] hover:text-white text-xs font-medium transition-colors flex items-center gap-2"
          >
            <Satellite className="w-3.5 h-3.5 text-[#00F0FF]" />
            <span>Explore NISAR L-Band</span>
          </Link>
        </div>

        {/* Mission Telemetry Ribbon */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-12 max-w-4xl mx-auto font-mono text-left">
          <div className="p-3.5 rounded-xl bg-[#070B12]/80 border border-[#192233]">
            <span className="text-[10px] text-[#8A99AD] block uppercase">Radar Band</span>
            <span className="text-white font-bold text-sm">NISAR L-Band (24 cm)</span>
            <span className="text-[10px] text-[#10B981] block mt-0.5">Canopy Penetrating</span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#070B12]/80 border border-[#192233]">
            <span className="text-[10px] text-[#8A99AD] block uppercase">Deformation Limit</span>
            <span className="text-white font-bold text-sm">±1.4 mm Precision</span>
            <span className="text-[10px] text-[#00F0FF] block mt-0.5">Continuous cGPS Anchor</span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#070B12]/80 border border-[#192233]">
            <span className="text-[10px] text-[#8A99AD] block uppercase">Target Complex</span>
            <span className="text-white font-bold text-sm">Kopili & Dauki Faults</span>
            <span className="text-[10px] text-[#8A99AD] block mt-0.5">Assam-Meghalaya Arc</span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#070B12]/80 border border-[#192233]">
            <span className="text-[10px] text-[#8A99AD] block uppercase">AI Inference</span>
            <span className="text-white font-bold text-sm">Dual V5 / V4 Engine</span>
            <span className="text-[10px] text-[#10B981] block mt-0.5">1.49 ms Latency</span>
          </div>
        </div>
      </div>
    </section>
  );
}