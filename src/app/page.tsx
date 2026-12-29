// src/app/page.tsx
"use client";

import LandingNavbar from "@/components/landing/LandingNavbar";
import ScrollGlobe from "@/components/landing/ScrollGlobe";
import LandingCapabilities from "@/components/landing/LandingCapabilities";
import Starfield from "@/components/ui/Starfield";
import MobileHomeView from "@/components/mobile/MobileHomeView";

const tectraSections = [
  {
    id: "hero",
    badge: "01 · OBSERVATORY",
    title: "Seeing through the\u00A0crust.",
    subtitle: "Dancing with the\u00A0SARs.",
    description:
      "Raw Synthetic Aperture Radar from orbit is dense, complex, and opaque to non-specialists. TECTRA translates petabytes of NASA–ISRO NISAR L-band microwave phase cycles into an intuitive, millimeter-scale tectonic observatory.",
    align: "left" as const,
    actions: [
      { label: "Launch Workbench", variant: "primary" as const, href: "/workbench" },
      { label: "Capabilities", variant: "secondary" as const, href: "/capabilities" },
    ],
  },
  {
    id: "canopy",
    badge: "02 · L-BAND MICROWAVE PHYSICS",
    title: "Piercing the",
    subtitle: "Subtropical\u00A0Jungle",
    description:
      "Optical satellites only photograph leaf tops. High-frequency C-band radar scatters in wet foliage. NISAR's 24.0 cm L-band microwaves slice through dense Meghalaya forests to measure bedrock motion directly.",
    align: "center" as const,
    features: [
      {
        title: "True Bedrock Reflection",
        description:
          "Longer 24 cm wavelength avoids volume scattering inside forest canopy",
      },
      {
        title: "High Interferometric Coherence",
        description:
          "Maintains temporal phase correlation (γ > 0.78) across monsoon seasons",
      },
    ],
  },
  {
    id: "insar",
    badge: "03 · GEODETIC INTERFEROMETRY",
    title: "Millimeter Fault",
    subtitle: "Deformation\u00A0Tracking",
    description:
      "When the ground shifts, the radar wave's return path changes by fractions of a wavelength. TECTRA extracts continuous shear strain gradients across the Kopili Fault Zone and Dauki Thrust.",
    align: "left" as const,
    features: [
      {
        title: "12-Day Orbital Repeat",
        description:
          "Constant baseline monitoring over the Assam-Meghalaya seismic gap",
      },
      {
        title: "Okada Fault Inversion",
        description:
          "Maps 2D surface Line-of-Sight fringes down to 14.8 km locked hypocenters",
      },
    ],
  },
  {
    id: "ai-geodesy",
    badge: "04 · AUTONOMOUS CONSENSUS",
    title: "Dual AI & GNSS",
    subtitle: "Pre-Seismic\u00A0Intelligence",
    description:
      "TECTRA V6 (4-channel NISAR L2 GUNW V1 with Copernicus GLO-30 DEM slope), companion V4 (Sentinel-1C/D 6-day dual constellation), Continuous-Time BiGRU v4, and Native-Masked Consensus Meta-Learner v2 fuse 16 GNSS stations with live NCS-India · EMSC · USGS micro-seismicity.",
    align: "center" as const,
    actions: [
      {
        label: "Explore Interactive Workbench",
        variant: "primary" as const,
        href: "/workbench",
      },
    ],
  },
];

export default function Home() {
  return (
    <>
      <div className="block lg:hidden">
        <MobileHomeView />
      </div>

      <div className="hidden lg:block">
        <div className="relative min-h-screen bg-[#030508] text-[#E2E8F0] selection:bg-[#FF2A36] selection:text-white flex flex-col font-sans overflow-x-hidden">
      {/* 1. Deep Space Starfield Canvas */}
      <Starfield />

      {/* 2. Specular Liquid Glass Floating Dock */}
      <LandingNavbar />

      {/* 3. Narrative Sections & Earth Choreography */}
      <main className="flex-1 relative z-10">
        <ScrollGlobe sections={tectraSections} />
        <LandingCapabilities />
      </main>

      {/* 4. Frosted Mission Control Footer */}
      <footer className="relative z-10 border-t border-[#192233]/60 py-8 px-6 bg-[#030508]/85 backdrop-blur-md font-mono text-xs text-[#8A99AD]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            <span className="text-white font-bold tracking-wider">TECTRA</span>
            <span className="text-white/20">&mdash;</span>
            <span>NASA Space Apps 2026</span>
          </div>
          <div className="text-[11px] text-[#8A99AD] tracking-wide">
            NISAR Validated L-Band, Sentinel-1C/D C-Band &amp; Live Seismic Observatory
          </div>
        </div>
      </footer>
        </div>
      </div>
    </>
  );
}