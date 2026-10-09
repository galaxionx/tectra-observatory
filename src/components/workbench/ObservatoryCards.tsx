"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";

export default function ObservatoryInsights() {
  return (
    <div className="mt-8 pt-8 border-t border-white/[0.08]">
      {/* Section Header */}
      <div className="mb-5 space-y-1">
        <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
          GEODETIC OBSERVATORY INSIGHTS
        </span>
        <h2 className="text-lg font-medium text-white tracking-tight">
          Planetary Crust & Satellite Mechanics
        </h2>
      </div>

      {/* 21st.dev Features-8 Grid */}
      <div className="grid grid-cols-6 gap-4">
        {/* CARD 1: Continental Drift (Features-8 Oval Metric Archetype) */}
        <Card className="relative col-span-full flex overflow-hidden lg:col-span-2 border border-white/10 bg-zinc-950/70 backdrop-blur-md">
          <CardContent className="relative m-auto size-fit pt-6 pb-6 text-center">
            <div className="relative flex h-24 w-56 items-center mx-auto">
              <svg
                className="text-zinc-800 absolute inset-0 size-full"
                viewBox="0 0 254 104"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M112.891 97.7022C140.366 97.0802 171.004 94.6715 201.087 87.5116C210.43 85.2881 219.615 82.6412 228.284 78.2473C232.198 76.3179 235.905 73.9942 239.348 71.3124C241.85 69.2557 243.954 66.7571 245.555 63.9408C249.34 57.3235 248.281 50.5341 242.498 45.6109C239.033 42.7237 235.228 40.2703 231.169 38.3054C219.443 32.7209 207.141 28.4382 194.482 25.534C184.013 23.1927 173.358 21.7755 162.64 21.2989C161.376 21.3512 160.113 21.181 158.908 20.796C158.034 20.399 156.857 19.1682 156.962 18.4535C157.115 17.8927 157.381 17.3689 157.743 16.9139C158.104 16.4588 158.555 16.0821 159.067 15.8066C160.14 15.4683 161.274 15.3733 162.389 15.5286C179.805 15.3566 196.626 18.8373 212.998 24.462C220.978 27.2494 228.798 30.4747 236.423 34.1232C240.476 36.1159 244.202 38.7131 247.474 41.8258C254.342 48.2578 255.745 56.9397 251.841 65.4892C249.793 69.8582 246.736 73.6777 242.921 76.6327C236.224 82.0192 228.522 85.4602 220.502 88.2924C205.017 93.7847 188.964 96.9081 172.738 99.2109C153.442 101.949 133.993 103.478 114.506 103.79C91.1468 104.161 67.9334 102.97 45.1169 97.5831C36.0094 95.5616 27.2626 92.1655 19.1771 87.5116C13.839 84.5746 9.1557 80.5802 5.41318 75.7725C-0.54238 67.7259 -1.13794 59.1763 3.25594 50.2827C5.82447 45.3918 9.29572 41.0315 13.4863 37.4319C24.2989 27.5721 37.0438 20.9681 50.5431 15.7272C68.1451 8.8849 86.4883 5.1395 105.175 2.83669C129.045 0.0992292 153.151 0.134761 177.013 2.94256C197.672 5.23215 218.04 9.01724 237.588 16.3889C240.089 17.3418 242.498 18.5197 244.933 19.6446C246.627 20.4387 247.725 21.6695 246.997 23.615C246.455 25.1105 244.814 25.5605 242.63 24.5811C230.322 18.9961 217.233 16.1904 204.117 13.4376C188.761 10.3438 173.2 8.36665 157.558 7.52174C129.914 5.70776 102.154 8.06792 75.2124 14.5228C60.6177 17.8788 46.5758 23.2977 33.5102 30.6161C26.6595 34.3329 20.4123 39.0673 14.9818 44.658C12.9433 46.8071 11.1336 49.1622 9.58207 51.6855C4.87056 59.5336 5.61172 67.2494 11.9246 73.7608C15.2064 77.0494 18.8775 79.925 22.8564 82.3236C31.6176 87.7101 41.3848 90.5291 51.3902 92.5804C70.6068 96.5773 90.0219 97.7419 112.891 97.7022Z"
                  fill="currentColor"
                />
              </svg>
              <span className="mx-auto block w-fit text-5xl font-semibold font-mono tracking-tight text-white">
                ~40 mm
              </span>
            </div>
            <h3 className="mt-6 text-center text-xl font-medium text-white tracking-tight">
              Continental Collision
            </h3>
            <p className="mt-2 text-center text-xs text-zinc-400 font-light leading-relaxed max-w-xs mx-auto">
              The Indian Plate presses steadily north-east into Asia at 40 mm every year, slowly building up tectonic strain along regional fault lines.
            </p>
          </CardContent>
        </Card>

        {/* CARD 2: Deep Radar Penetration (Features-8 Concentric Target Ring Archetype) */}
        <Card className="relative col-span-full overflow-hidden sm:col-span-3 lg:col-span-2 border border-white/10 bg-zinc-950/70 backdrop-blur-md">
          <CardContent className="pt-6 pb-6 text-center">
            {/* Concentric Ring Target */}
            <div className="relative mx-auto flex aspect-square size-32 rounded-full border border-white/10 before:absolute before:-inset-2 before:rounded-full before:border before:border-white/5">
              <svg
                className="m-auto size-20 text-[#00F0FF]"
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Microwave Radar Waves Piercing Horizon */}
                <path
                  d="M10 30 C 30 15, 70 15, 90 30"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeOpacity="0.3"
                />
                <path
                  d="M20 45 C 35 35, 65 35, 80 45"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeOpacity="0.6"
                />
                <path
                  d="M30 60 C 40 52, 60 52, 70 60"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeOpacity="1"
                />
                <circle cx="50" cy="75" r="4" fill="currentColor" />
                <line x1="50" y1="75" x2="50" y2="88" stroke="currentColor" strokeWidth="2" strokeDasharray="2 2" />
              </svg>
            </div>

            <div className="relative z-10 mt-6 space-y-2 text-center">
              <h3 className="text-xl font-medium text-white tracking-tight">
                Canopy Penetration
              </h3>
              <p className="text-xs text-zinc-400 font-light leading-relaxed max-w-xs mx-auto">
                NISAR&apos;s 24 cm microwave radar passes cleanly through dense subtropical forest leaves to detect solid bedrock movement from orbit.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* CARD 3: Subsurface Locking Depth (Features-8 Waveform Horizon Archetype) */}
        <Card className="relative col-span-full overflow-hidden sm:col-span-3 lg:col-span-2 border border-white/10 bg-zinc-950/70 backdrop-blur-md">
          <CardContent className="pt-6 pb-6 text-center">
            {/* Horizon Cutaway Graphic */}
            <div className="pt-2 px-4">
              <svg
                className="w-full h-28 mx-auto"
                viewBox="0 0 280 110"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="horizonGradient" x1="0" y1="0" x2="0" y2="110" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#00F0FF" stopOpacity="0.25" />
                    <stop offset="1" stopColor="#00F0FF" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Surface Ground */}
                <line x1="10" y1="20" x2="270" y2="20" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
                <text x="14" y="14" fill="#71717A" fontSize="9" fontFamily="monospace">
                  SURFACE (0 KM)
                </text>

                {/* Subsurface Strain Fill */}
                <path
                  d="M 10 20 L 10 75 Q 90 75 140 88 Q 190 75 270 75 L 270 20 Z"
                  fill="url(#horizonGradient)"
                />

                {/* 14.8 km Lock Line */}
                <line x1="10" y1="88" x2="270" y2="88" stroke="#00F0FF" strokeWidth="2" strokeDasharray="4 4" />
                <circle cx="140" cy="88" r="4.5" fill="#00F0FF" />
                <circle cx="140" cy="88" r="9" stroke="#00F0FF" strokeWidth="1" strokeOpacity="0.5" />

                <text x="155" y="92" fill="#FFFFFF" fontSize="10" fontFamily="monospace" fontWeight="bold">
                  14.8 KM
                </text>
              </svg>
            </div>

            <div className="relative z-10 mt-3 space-y-2 text-center">
              <h3 className="text-xl font-medium text-white tracking-tight">
                14.8 km Lock Horizon
              </h3>
              <p className="text-xs text-zinc-400 font-light leading-relaxed max-w-xs mx-auto">
                Underground rock interfaces stay tightly locked until reaching the deep granite layer where tectonic friction concentrates.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}