"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";

interface TectraLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  showVersion?: boolean;
}

export default function TectraLogo({
  size = "md",
  showSubtitle = true,
  showVersion = true,
}: TectraLogoProps) {
  const [imageError, setImageError] = useState(false);

  const iconSizes = {
    sm: "w-6 h-6",
    md: "w-8 h-8",
    lg: "w-10 h-10",
  };

  const textSizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-2xl",
  };

  return (
    <Link href="/" className="flex items-center gap-3 group select-none">
      {/* 1. Logo Emblem: Supports /logo.png or falls back to geometric radar aperture */}
      <div
        className={`${iconSizes[size]} relative rounded-lg bg-[#070B12] border border-[#192233] group-hover:border-[#FF2A36]/60 transition-all flex items-center justify-center overflow-hidden shadow-[0_0_15px_rgba(255,42,54,0.15)] flex-shrink-0`}
      >
        {!imageError ? (
          <Image
            src="/logo.png"
            alt="TECTRA Logo"
            width={40}
            height={40}
            className="w-full h-full object-contain p-1"
            onError={() => setImageError(true)}
            priority
          />
        ) : (
          /* Geometric Aperture SVG Mark (Iconic TECTRA Radar Core) */
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="w-5 h-5 text-[#FF2A36] transform group-hover:scale-105 transition-transform"
          >
            {/* Outer Hexagonal Shield */}
            <path
              d="M16 2L28 9V23L16 30L4 23V9L16 2Z"
              stroke="#192233"
              strokeWidth="2"
            />
            {/* Active Radar Beam Sweep */}
            <path
              d="M16 6L24 11V21L16 26L8 21V11L16 6Z"
              stroke="#FF2A36"
              strokeWidth="1.8"
              strokeOpacity="0.8"
            />
            {/* Internal Coordinate Intersection */}
            <line x1="16" y1="6" x2="16" y2="26" stroke="#00F0FF" strokeWidth="1.2" strokeDasharray="2 2" />
            <line x1="8" y1="16" x2="24" y2="16" stroke="#00F0FF" strokeWidth="1.2" strokeDasharray="2 2" />
            {/* Core Hypocenter Node */}
            <circle cx="16" cy="16" r="2.2" fill="#FFFFFF" />
          </svg>
        )}
      </div>

      {/* 2. Brand Wordmark & Metadata */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <span
            className={`${textSizes[size]} font-bold tracking-wider text-white group-hover:text-[#00F0FF] transition-colors font-sans`}
          >
            TECTRA
          </span>

          {showVersion && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#FF2A36]/15 border border-[#FF2A36]/40 text-[#FF2A36] tracking-tight">
              v5.0 NISAR
            </span>
          )}
        </div>

        {showSubtitle && (
          <span className="text-[9px] font-mono tracking-widest text-[#8A99AD] uppercase -mt-0.5">
            Tectonic Temporal Risk Analysis
          </span>
        )}
      </div>
    </Link>
  );
}