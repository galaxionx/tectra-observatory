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
    alt: "Standard cameras are blocked by clouds and thick forests. NASA–ISRO's long-wave radar passes straight through Meghalaya's jungle canopy and corrects for steep hills to track real ground movement.",
    badge: "4-CHANNEL V6 L-BAND",
    badgeColor: "text-[#00F0FF] border-[#00F0FF]/35 bg-[#00F0FF]/15",
    title: "Seeing Through Dense Jungle",
    subtitle: "Space Radar · Sees Past Clouds & Trees",
    meta: [
      { label: "What It Measures", value: "Ground Shift & Slope" },
      { label: "Works Through", value: "Clouds, Rain & Jungle" },
      { label: "Hill Correction", value: "3D Terrain Elevation" },
      { label: "Scan Schedule", value: "Every 12 Days (From Space)" },
    ],
  },
  {
    src: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1000&q=85",
    alt: "Heavy monsoon moisture can look like ground movement in a single satellite scan. Our AI compares multiple passes over weeks to separate passing weather from genuine slow fault motion.",
    badge: "CONTINUOUS-TIME BiGRU v4",
    badgeColor: "text-[#F59E0B] border-[#F59E0B]/35 bg-[#F59E0B]/15",
    title: "Filtering Weather False Alarms",
    subtitle: "Time-Series AI · Ignores Rain & Humidity",
    meta: [
      { label: "How It Checks", value: "Compares Past Scans" },
      { label: "Blocks Noise From", value: "Monsoon & Moisture" },
      { label: "Time Memory", value: "3 to 6 Satellite Passes" },
      { label: "Goal", value: "Zero Weather False Alarms" },
    ],
  },
  {
    src: "https://cdn.sanity.io/images/6hyh0jz5/production/a53dbdbf0937317a08151ebf9532196327e497b8-2106x1328.jpg",
    alt: "Instead of trusting a single model, a master AI weighs readings from multiple satellites and timing patterns together — and safely skips any sensor that is temporarily offline.",
    badge: "MASKED META-LEARNER v2",
    badgeColor: "text-[#FF2A36] border-[#FF2A36]/35 bg-[#FF2A36]/15",
    title: "Multi-Brain AI Agreement",
    subtitle: "Cross-Check System · Never Relies on One Sensor",
    meta: [
      { label: "Satellites Used", value: "NASA–ISRO & European Radar" },
      { label: "Decision Rule", value: "All Sensors Must Agree" },
      { label: "Safety Backup", value: "Ignores Offline Feeds" },
      { label: "Output", value: "One Unified Fault Score" },
    ],
  },
  {
    src: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=85",
    alt: "Surface ripples reveal what is happening miles underground. TECTRA estimates how much strain is building deep along the Kopili, Dauki, and Shillong fault zones.",
    badge: "DEEP CRUST PHYSICS",
    badgeColor: "text-[#00F0FF] border-[#00F0FF]/35 bg-[#00F0FF]/15",
    title: "Underground Stress Mapping",
    subtitle: "Deep Fault Physics · 15 km Below the Surface",
    meta: [
      { label: "Depth Tracked", value: "Down to 15 km Deep" },
      { label: "Monitored Faults", value: "Kopili · Dauki · Shillong" },
      { label: "Tracks", value: "Stress Build-Up & Slip" },
      { label: "Precision", value: "Millimeter Ground Shift" },
    ],
  },
  {
    src: "https://media.defense.gov/2020/Oct/14/2002516820/1200/1200/0/201014-X-MR661-001.JPG",
    alt: "Space radar readings are cross-checked against 16 permanent bedrock GPS stations and live tremor reports across Assam–Meghalaya to confirm real land motion every day.",
    badge: "GROUND TRUTH BACKUP",
    badgeColor: "text-[#F59E0B] border-[#F59E0B]/35 bg-[#F59E0B]/15",
    title: "GNSS & Live Micro-Seismicity",
    subtitle: "Ground Truth · Bedrock GPS & Live Quake Sensors",
    meta: [
      { label: "Ground Networks", value: "16 GPS & 3 Quake Feeds" },
      { label: "Plate Motion", value: "4 cm / Year Northeast" },
      { label: "Quake Sources", value: "NCS India · EMSC · USGS" },
      { label: "Watch Area", value: "250 km Around Kopili" },
    ],
  },
  {
    src: "https://www.zelladc.com/wp-content/uploads/2024/05/Server-room-challanges.jpg",
    alt: "Every 15 minutes, TECTRA automatically pulls live tremor reports from Indian and global seismic networks, refreshes regional risk odds, and grades its own past forecasts for accuracy.",
    badge: "24/7 AUTOMATION",
    badgeColor: "text-[#00F0FF] border-[#00F0FF]/35 bg-[#00F0FF]/15",
    title: "Hands-Free Cloud Pipeline",
    subtitle: "24/7 Live Updates · Indian & Global Quake Feeds",
    meta: [
      { label: "Quake Networks", value: "NCS India · EMSC · USGS" },
      { label: "Refresh Rate", value: "Every 15 Minutes" },
      { label: "Self-Check", value: "Auto-Graded Weekly" },
      { label: "Operation", value: "24/7 Automated Cloud" },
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
            HOW TECTRA WORKS
          </div>
          <h1 className="text-[1.5rem] font-semibold text-white leading-snug tracking-tight mt-1">
            Turning space radar into clear earthquake insights.
          </h1>
          <p className="text-xs text-zinc-400 font-light mt-1.5 leading-relaxed">
            Swipe through the six satellite, physics, and AI layers monitoring Northeast India.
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
