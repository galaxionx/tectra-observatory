// src/components/ui/PageTransitionLoader.tsx
"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import EarthLoader from "@/components/ui/EarthLoader";

export default function PageTransitionLoader() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  // Trigger brief transition whenever pathname changes
  useEffect(() => {
    setLoading(true);
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 450); // 450ms smooth transition window

    return () => clearTimeout(timeout);
  }, [pathname]);

  if (!loading) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-[#030508]/80 backdrop-blur-md transition-opacity duration-300">
      <EarthLoader label="Routing Telemetry..." />
    </div>
  );
}