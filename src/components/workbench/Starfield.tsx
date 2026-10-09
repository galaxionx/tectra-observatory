"use client";

import React, { useMemo } from "react";

export default function Starfield() {
  // Deterministic starfield layout (zero hydration mismatch)
  const stars = useMemo(() => {
    const items = [];
    const seed = [
      { x: 5, y: 12, s: 1, o: 0.4 },
      { x: 14, y: 35, s: 1.5, o: 0.65 },
      { x: 22, y: 8, s: 1, o: 0.3 },
      { x: 31, y: 78, s: 2, o: 0.7 },
      { x: 42, y: 22, s: 1, o: 0.45 },
      { x: 48, y: 64, s: 1.5, o: 0.5 },
      { x: 58, y: 15, s: 1, o: 0.35 },
      { x: 67, y: 82, s: 2, o: 0.6 },
      { x: 74, y: 44, s: 1, o: 0.5 },
      { x: 83, y: 19, s: 1.5, o: 0.55 },
      { x: 89, y: 72, s: 1, o: 0.3 },
      { x: 95, y: 38, s: 2, o: 0.7 },
      { x: 9, y: 88, s: 1, o: 0.4 },
      { x: 19, y: 56, s: 1.5, o: 0.45 },
      { x: 27, y: 92, s: 1, o: 0.35 },
      { x: 36, y: 41, s: 2, o: 0.65 },
      { x: 52, y: 95, s: 1, o: 0.5 },
      { x: 63, y: 51, s: 1.5, o: 0.4 },
      { x: 79, y: 85, s: 1, o: 0.3 },
      { x: 88, y: 3, s: 2, o: 0.6 },
      { x: 93, y: 91, s: 1, o: 0.45 },
      { x: 3, y: 62, s: 1.5, o: 0.5 },
      { x: 17, y: 27, s: 1, o: 0.35 },
      { x: 71, y: 11, s: 1.5, o: 0.55 },
      { x: 85, y: 61, s: 1, o: 0.4 },
      { x: 44, y: 4, s: 2, o: 0.65 },
      { x: 55, y: 39, s: 1, o: 0.3 },
    ];
    return seed;
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Deep space radial ambient gradient */}
      <div className="absolute inset-0 bg-[#030508]" />
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-[#00F0FF]/[0.02] rounded-full blur-[140px]" />
      <div className="absolute bottom-0 left-1/3 w-[500px] h-[500px] bg-[#192233]/20 rounded-full blur-[120px]" />

      {/* Fixed star elements */}
      {stars.map((star, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.s}px`,
            height: `${star.s}px`,
            opacity: star.o,
          }}
        />
      ))}
    </div>
  );
}