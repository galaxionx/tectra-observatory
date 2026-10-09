// src/app/loading.tsx
import React from "react";
import EarthLoader from "@/components/ui/EarthLoader";
import Starfield from "@/components/ui/Starfield";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#030508] text-white">
      <Starfield />
      <div className="relative z-10">
        <EarthLoader label="Connecting to TECTRA..." />
      </div>
    </div>
  );
}