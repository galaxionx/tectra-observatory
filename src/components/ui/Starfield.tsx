"use client";

import React, { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  size: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  color: string;
}

export default function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let stars: Star[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.scale(dpr, dpr);

      // Star density: calibrated for rich deep-space backdrop
      const starCount = Math.floor((width * height) / 2800);
      stars = [];

      for (let i = 0; i < starCount; i++) {
        const rand = Math.random();
        // 80% Crisp White, 14% Radar Cyan, 6% Warm Amber
        let color = "226, 232, 240";
        if (rand > 0.86) {
          color = "0, 240, 255"; // Radar Cyan
        } else if (rand > 0.80) {
          color = "251, 191, 36"; // L-Band Gold
        }

        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: Math.random() < 0.85 ? Math.random() * 0.9 + 0.4 : Math.random() * 1.5 + 1.1,
          baseAlpha: Math.random() * 0.5 + 0.3,
          twinkleSpeed: Math.random() * 0.015 + 0.005,
          phase: Math.random() * Math.PI * 2,
          color,
        });
      }
    };

    window.addEventListener("resize", resize);
    resize();

    let t = 0;
    const render = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      t += 1;

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        const alpha = Math.max(
          0.1,
          star.baseAlpha + Math.sin(t * star.twinkleSpeed + star.phase) * 0.28
        );

        ctx.fillStyle = `rgba(${star.color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
}