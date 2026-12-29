// src/components/ui/MobileBlocker.tsx
"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Monitor } from "lucide-react";

export default function MobileBlocker() {
  const pathname = usePathname();

  if (pathname?.startsWith("/workbench")) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[#030508] p-6 text-center select-none overflow-hidden lg:hidden">
      {/* Ambient background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] bg-[#d36604]/10 blur-[90px] rounded-full" />
      </div>

      <div className="relative z-10 flex flex-col items-center max-w-sm">
        {/* Retro TV Container (Scaled for Mobile Screens) */}
        <div className="tv-scale-wrapper">
          <div className="main_wrapper">
            <div className="main">
              {/* Antenna */}
              <div className="antenna">
                <div className="antenna_shadow" />
                <div className="a1" />
                <div className="a1d" />
                <div className="a2" />
                <div className="a2d" />
              </div>

              {/* TV Body */}
              <div className="tv">
                <div className="cruve">
                  <svg
                    className="curve_svg"
                    viewBox="0 0 189.929 189.929"
                  >
                    <path
                      d="M70.343,70.343c-30.554,30.553-44.806,72.7-39.102,115.635l-29.738,3.951C-5.442,137.659,11.917,86.34,49.129,49.13
                      C86.34,11.918,137.664-5.445,189.928,1.502l-3.95,29.738C143.041,25.54,100.895,39.789,70.343,70.343z"
                      fill="#1d0e01"
                    />
                  </svg>
                </div>
                <div className="display_div">
                  <div className="screen_out">
                    <div className="screen_out1">
                      <div className="screenM">
                        <span className="notfound_text">DESKTOP ONLY</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="lines">
                  <div className="line1" />
                  <div className="line2" />
                  <div className="line3" />
                </div>
                <div className="buttons_div">
                  <div className="b1">
                    <div />
                  </div>
                  <div className="b2" />
                  <div className="speakers">
                    <div className="g1">
                      <div className="g11" />
                      <div className="g12" />
                      <div className="g13" />
                    </div>
                    <div className="g" />
                    <div className="g" />
                  </div>
                </div>
              </div>

              {/* TV Stand Base */}
              <div className="bottom">
                <div className="base1" />
                <div className="base2" />
                <div className="base3" />
              </div>
            </div>
          </div>
        </div>

        {/* Informative Aerospace Notice */}
        <div className="mt-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-zinc-900/80 backdrop-blur-md text-[11px] font-mono text-[#F59E0B]">
            <Monitor className="size-3.5" />
            <span>DESKTOP ENVIRONMENT REQUIRED</span>
          </div>

          <h2 className="text-xl font-semibold text-white tracking-tight">
            Not Available on Mobile Devices Yet
          </h2>

          <p className="text-xs text-zinc-400 font-light leading-relaxed max-w-xs mx-auto">
            Sorry, we are not available on mobile devices yet. Please open TECTRA through a <strong className="text-zinc-200 font-medium">Desktop/PC</strong> to access the geodetic radar workbench and 3D planetary observatory.
          </p>

          <div className="pt-2 text-[10px] font-mono text-zinc-600 uppercase tracking-widest">
            Min Viewport: 1024px · NASA Space Apps 2026
          </div>
        </div>
      </div>

      <style jsx>{`
        .tv-scale-wrapper {
          font-size: 11px;
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .main_wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 20em;
          height: 16em;
          position: relative;
        }

        .main {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        .antenna {
          width: 5em;
          height: 5em;
          border-radius: 50%;
          border: 2px solid black;
          background-color: #f27405;
          margin-bottom: -6em;
          z-index: 1;
          position: relative;
        }

        .antenna_shadow {
          position: absolute;
          background-color: transparent;
          width: 50px;
          height: 56px;
          margin-left: 1.68em;
          border-radius: 45%;
          transform: rotate(140deg);
          border: 4px solid transparent;
          box-shadow: inset 0px 16px #a85103, inset 0px 16px 1px 1px #a85103;
        }

        .antenna::after {
          content: "";
          position: absolute;
          margin-top: -9.4em;
          margin-left: 0.4em;
          transform: rotate(-25deg);
          width: 1em;
          height: 0.5em;
          border-radius: 50%;
          background-color: #f69e50;
        }

        .antenna::before {
          content: "";
          position: absolute;
          margin-top: 0.2em;
          margin-left: 1.25em;
          transform: rotate(-20deg);
          width: 1.5em;
          height: 0.8em;
          border-radius: 50%;
          background-color: #f69e50;
        }

        .a1 {
          position: relative;
          top: -102%;
          left: -130%;
          width: 12em;
          height: 5.5em;
          border-radius: 50px;
          background-image: linear-gradient(#171717, #171717, #353535, #353535, #171717);
          transform: rotate(-29deg);
          clip-path: polygon(50% 0%, 49% 100%, 52% 100%);
        }

        .a1d {
          position: relative;
          top: -211%;
          left: -35%;
          transform: rotate(45deg);
          width: 0.5em;
          height: 0.5em;
          border-radius: 50%;
          border: 2px solid black;
          background-color: #979797;
          z-index: 99;
        }

        .a2 {
          position: relative;
          top: -210%;
          left: -10%;
          width: 12em;
          height: 4em;
          border-radius: 50px;
          background-image: linear-gradient(#171717, #171717, #353535, #353535, #171717);
          margin-right: 5em;
          clip-path: polygon(47% 0, 47% 0, 34% 34%, 54% 25%, 32% 100%, 29% 96%, 49% 32%, 30% 38%);
          transform: rotate(-8deg);
        }

        .a2d {
          position: relative;
          top: -294%;
          left: 94%;
          width: 0.5em;
          height: 0.5em;
          border-radius: 50%;
          border: 2px solid black;
          background-color: #979797;
          z-index: 99;
        }

        .tv {
          width: 17em;
          height: 9em;
          margin-top: 3em;
          border-radius: 15px;
          background-color: #d36604;
          display: flex;
          justify-content: center;
          border: 2px solid #1d0e01;
          box-shadow: inset 0.2em 0.2em #e69635;
          position: relative;
          z-index: 2;
        }

        .curve_svg {
          position: absolute;
          margin-top: 0.25em;
          margin-left: -0.25em;
          height: 12px;
          width: 12px;
        }

        .display_div {
          display: flex;
          align-items: center;
          align-self: center;
          justify-content: center;
          border-radius: 15px;
          box-shadow: 3.5px 3.5px 0px #e69635;
        }

        .screen_out {
          width: auto;
          height: auto;
          border-radius: 10px;
        }

        .screen_out1 {
          width: 11em;
          height: 7.75em;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
        }

        .screenM {
          width: 13em;
          height: 7.85em;
          position: relative;
          background: linear-gradient(
            to right,
            #002fc6 0%,
            #002bb2 14.2857%,
            #3a3a3a 14.2857%,
            #303030 28.5714%,
            #ff0afe 28.5714%,
            #f500f4 42.8571%,
            #6c6c6c 42.8571%,
            #626262 57.1428%,
            #0affd9 57.1428%,
            #00f5ce 71.4285%,
            #3a3a3a 71.4285%,
            #303030 85.7142%,
            white 85.7142%,
            #fafafa 100%
          );
          border-radius: 10px;
          border: 2px solid black;
          z-index: 99;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }

        .screenM:before {
          content: "";
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          height: 68.47%;
          background: linear-gradient(
            to right,
            white 0%,
            #fafafa 14.2857%,
            #ffe60a 14.2857%,
            #f5dc00 28.5714%,
            #0affd9 28.5714%,
            #00f5ce 42.8571%,
            #10ea00 42.8571%,
            #0ed600 57.1428%,
            #ff0afe 57.1428%,
            #f500f4 71.4285%,
            #ed0014 71.4285%,
            #d90012 85.7142%,
            #002fc6 85.7142%,
            #002bb2 100%
          );
        }

        .screenM:after {
          content: "";
          position: absolute;
          left: 0;
          bottom: 0;
          width: 100%;
          height: 21.73%;
          background: linear-gradient(
            to right,
            #006c6b 0%,
            #005857 16.6666%,
            white 16.6666%,
            #fafafa 33.3333%,
            #001b75 33.3333%,
            #001761 50%,
            #6c6c6c 50%,
            #626262 66.6666%,
            #929292 66.6666%,
            #888888 83.3333%,
            #3a3a3a 83.3333%,
            #303030 100%
          );
        }

        .notfound_text {
          background-color: black;
          padding: 2px 6px;
          font-size: 0.8em;
          color: white;
          letter-spacing: 0.08em;
          border-radius: 4px;
          z-index: 10;
          font-family: monospace;
          font-weight: bold;
        }

        .lines {
          display: flex;
          column-gap: 0.1em;
          align-self: flex-end;
          margin-bottom: 0.5em;
        }

        .line1,
        .line3 {
          width: 2px;
          height: 0.5em;
          background-color: black;
          border-radius: 25px 25px 0px 0px;
          margin-top: 0.5em;
        }

        .line2 {
          flex-grow: 1;
          width: 2px;
          height: 1em;
          background-color: black;
          border-radius: 25px 25px 0px 0px;
        }

        .buttons_div {
          width: 4.25em;
          align-self: center;
          height: 8em;
          background-color: #e69635;
          border: 2px solid #1d0e01;
          padding: 0.6em;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          row-gap: 0.75em;
          box-shadow: 3px 3px 0px #e69635;
        }

        .b1,
        .b2 {
          width: 1.65em;
          height: 1.65em;
          border-radius: 50%;
          background-color: #7f5934;
          border: 2px solid black;
          box-shadow: inset 2px 2px 1px #b49577, -2px 0px #513721, -2px 0px 0px 1px black;
        }

        .speakers {
          display: flex;
          flex-direction: column;
          row-gap: 0.5em;
        }

        .speakers .g1 {
          display: flex;
          column-gap: 0.25em;
        }

        .speakers .g1 .g11,
        .g12,
        .g13 {
          width: 0.65em;
          height: 0.65em;
          border-radius: 50%;
          background-color: #7f5934;
          border: 2px solid black;
          box-shadow: inset 1.25px 1.25px 1px #b49577;
        }

        .speakers .g {
          width: auto;
          height: 2px;
          background-color: #171717;
        }

        .bottom {
          width: 100%;
          height: auto;
          display: flex;
          align-items: center;
          justify-content: center;
          column-gap: 8.7em;
          position: relative;
          z-index: 1;
        }

        .base1,
        .base2 {
          height: 1em;
          width: 2em;
          border: 2px solid #171717;
          background-color: #4d4d4d;
          margin-top: -0.15em;
        }

        .base3 {
          position: absolute;
          height: 0.15em;
          width: 17.5em;
          background-color: #171717;
          margin-top: 0.8em;
        }
      `}</style>
    </div>
  );
}