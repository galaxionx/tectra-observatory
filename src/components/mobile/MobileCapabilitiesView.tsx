"use client";

import React from "react";
import Link from "next/link";
import Starfield from "@/components/ui/Starfield";
import MobileCoverflowCarousel, {
  type MobileCapabilitySlide,
} from "@/components/mobile/MobileCoverflowCarousel";

const MOBILE_CAPABILITY_SLIDES: MobileCapabilitySlide[] = [
  {
    src: "https://www.esa.int/var/esa/storage/images/esa_multimedia/images/2021/03/amazon_rainforest/23215650-1-eng-GB/Amazon_rainforest_article.jpg",
    alt: "Four-channel NISAR L-band radar combines phase, coherence, Copernicus GLO-30 DEM slope, and look angle with fixed non-amplifying scaling to eliminate mountain false spikes.",
    badge: "4-CHANNEL V6 L-BAND",
    badgeColor: "text-[#00F0FF] border-[#00F0FF]/35 bg-[#00F0FF]/15",
    title: "Seeing Through Dense Jungle",
    subtitle: "NISAR V6 · 4-Channel + GLO-30 DEM Slope",
    meta: [
      { label: "Input Stack", value: "Phase · Coh · Slope · Look" },
      { label: "Terrain Prior", value: "Copernicus GLO-30 DEM" },
      { label: "Scaling", value: "Fixed Physical (Non-Amp)" },
      { label: "Repeat Cycle", value: "12-Day (747 km Orbit)" },
    ],
  },
  {
    src: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1000&q=85",
    alt: "Continuous-Time BiGRU v4 tracks 3 to 8 variable satellite passes conditioned on elapsed-day intervals and cumulative Benioff seismic strain to ignore transient weather noise.",
    badge: "CONTINUOUS-TIME BiGRU v4",
    badgeColor: "text-[#F59E0B] border-[#F59E0B]/35 bg-[#F59E0B]/15",
    title: "Filtering Weather False Alarms",
    subtitle: "Variable 3–8 Pass Memory & Δt Dynamics",
    meta: [
      { label: "Sequence Window", value: "3–8 Variable Passes" },
      { label: "Time Encoding", value: "Elapsed Δt Intervals" },
      { label: "Seismic Coupling", value: "Benioff Strain Index" },
      { label: "Architecture", value: "2-Layer BiGRU v4" },
    ],
  },
  {
    src: "https://cdn.sanity.io/images/6hyh0jz5/production/a53dbdbf0937317a08151ebf9532196327e497b8-2106x1328.jpg",
    alt: "Native-Masked Consensus Meta-Learner v2 applies -1e9 pre-softmax sensor validity gating and freshness decay across NISAR V6, Sentinel-1C/D V4, and BiGRU v4.",
    badge: "MASKED META-LEARNER v2",
    badgeColor: "text-[#FF2A36] border-[#FF2A36]/35 bg-[#FF2A36]/15",
    title: "Multi-Brain AI Agreement",
    subtitle: "Native -1e9 Validity Gating & Freshness Decay",
    meta: [
      { label: "AI Suite", value: "V6 · V4 · BiGRU v4 · Meta v2" },
      { label: "Offline Mask", value: "Exact -1e9 Pre-Softmax" },
      { label: "Outage Guard", value: "Skips Stale Overwrites" },
      { label: "Key Warning", value: "Calibrated TTF & Confidence" },
    ],
  },
  {
    src: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=85",
    alt: "Before an earthquake happens, rocks grind and bend miles underground. TECTRA measures millimeter surface ripples to calculate stress building 15 km deep along the Kopili Fault.",
    badge: "DEEP CRUST PHYSICS",
    badgeColor: "text-[#00F0FF] border-[#00F0FF]/35 bg-[#00F0FF]/15",
    title: "Underground Stress Mapping",
    subtitle: "Pinpointing Fault Lockups 15 km Deep",
    meta: [
      { label: "Danger Corridor", value: "Kopili Fault (Assam)" },
      { label: "Fault Type", value: "Side-by-Side Grinding" },
      { label: "Inspection Depth", value: "15 km Deep Underground" },
      { label: "Normal Motion", value: "< 1 mm / Year Slow Slip" },
    ],
  },
  {
    src: "https://media.defense.gov/2020/Oct/14/2002516820/1200/1200/0/201014-X-MR661-001.JPG",
    alt: "Satellites in orbit cross-check their phase maps against 16 permanent bedrock GPS stations and live micro-seismicity catalogs from NCS India, EMSC, and USGS across Assam–Meghalaya.",
    badge: "GROUND TRUTH BACKUP",
    badgeColor: "text-[#F59E0B] border-[#F59E0B]/35 bg-[#F59E0B]/15",
    title: "GNSS & Live Micro-Seismicity",
    subtitle: "16 GPS Stations + NCS India · EMSC · USGS",
    meta: [
      { label: "Ground Networks", value: "16 GPS + 3 Seismic" },
      { label: "Plate Speed", value: "4 cm / Year into Mountains" },
      { label: "Stress Physics", value: "Benioff Strain & b-Value" },
      { label: "Coverage", value: "250 km Kopili Radius" },
    ],
  },
  {
    src: "https://www.zelladc.com/wp-content/uploads/2024/05/Server-room-challanges.jpg",
    alt: "Every time NISAR or Sentinel-1C/D (6-day dual constellation) passes overhead, TECTRA automatically processes raw radar while a 15-minute seismic pulse keeps local earthquake stress fresh between orbits.",
    badge: "24/7 AUTOMATION",
    badgeColor: "text-[#00F0FF] border-[#00F0FF]/35 bg-[#00F0FF]/15",
    title: "Hands-Free Cloud Pipeline",
    subtitle: "NISAR L2 GUNW V1 + Sentinel-1C/D + 15-Min Pulse",
    meta: [
      { label: "Orbital Feeds", value: "NISAR (12d) · S1-C/D (6d)" },
      { label: "Seismic Pulse", value: "NCS · EMSC · USGS (15m)" },
      { label: "Orbital Sync", value: "Daily Kaggle v2.2 Runner" },
      { label: "Update Speed", value: "Fresh Warning in < 4 Mins" },
    ],
  },
];

export default function MobileCapabilitiesView() {
  return (
    <div className="relative min-h-screen bg-[#030508] text-zinc-100 pb-32 overflow-x-hidden">
      <Starfield />

      <div className="relative z-10 max-w-[460px] mx-auto space-y-3">
        {/* Clean Header */}
        <header className="px-4 pt-4">
          <div className="text-[0.625rem] font-mono text-zinc-500 uppercase tracking-wider">
            SYSTEM ARCHITECTURE &amp; CAPABILITIES
          </div>
          <h1 className="text-[1.5rem] font-semibold text-white leading-snug tracking-tight mt-1">
            Translating petabytes of radar phase into tectonic foresight.
          </h1>
          <p className="text-xs text-zinc-400 font-light mt-1.5 leading-relaxed">
            Swipe through the six satellite radar, physics, and AI layers behind TECTRA.
          </p>
        </header>

        {/* Touch-Swipeable 3D Coverflow Carousel */}
        <MobileCoverflowCarousel slides={MOBILE_CAPABILITY_SLIDES} />

        {/* Bottom CTA */}
        <div className="px-4 pt-1">
          <Link
            href="/workbench"
            className="w-full bg-white text-zinc-950 font-medium rounded-xl py-3 text-sm text-center block active:bg-zinc-200 transition-colors"
          >
            Open Live Workbench →
          </Link>
        </div>
      </div>
    </div>
  );
}
