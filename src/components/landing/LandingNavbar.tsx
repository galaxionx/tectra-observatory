"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import FlightButton from "@/components/ui/FlightButton";

export default function LandingNavbar() {
  const [activeTab, setActiveTab] = useState<"mission" | "capabilities" | "workbench">("mission");
  const pathname = usePathname();
  const isWorkbench = pathname === "/workbench";

  useEffect(() => {
    if (pathname === "/workbench") {
      setActiveTab("workbench");
    } else if (pathname === "/capabilities") {
      setActiveTab("capabilities");
    } else {
      setActiveTab("mission");
    }
  }, [pathname]);

  return (
    <>
      {isWorkbench && (
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 h-28 bg-gradient-to-b from-[#030508] via-[#030508]/95 to-transparent pointer-events-none z-30"
        />
      )}
      <header className="fixed top-4 left-0 right-0 z-50 px-4 sm:px-8 pointer-events-none">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-14">
          
          {/* Top-Left: Standalone TECTRA Emblem */}
          <div className="w-12 md:w-32 flex items-center justify-start pointer-events-auto">
            <Link
              href="/"
              onClick={() => {
                if (pathname === "/") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className="group flex items-center justify-center transition-transform duration-300 hover:scale-105"
              aria-label="TECTRA Home"
            >
              <div className="relative w-12 h-12 overflow-hidden flex-shrink-0">
                <img
                  src="/tectra-logo.svg"
                  alt="TECTRA Logo"
                  className="absolute left-1/2 -translate-x-1/2 w-[240%] h-[240%] max-w-none object-contain pointer-events-none filter drop-shadow-[0_0_12px_rgba(255,42,54,0.45)] transition-all duration-300 group-hover:drop-shadow-[0_0_20px_rgba(255,42,54,0.8)]"
                  style={{ top: "-51%" }}
                />
              </div>
            </Link>
          </div>

          {/* Center: UIverse Specular Glass Menu Dock */}
          <div className="pointer-events-auto flex items-center">
            <nav className="tectra-glass-menu" aria-label="Main Navigation">
              {/* Tab 1: Mission */}
              <Link
                href="/"
                onClick={() => {
                  setActiveTab("mission");
                  if (pathname === "/") {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                className={activeTab === "mission" ? "active" : ""}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-5 h-5"
                >
                  <path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z" />
                  <path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
                </svg>
                <span>Mission</span>
              </Link>

              {/* Tab 2: Capabilities */}
              <Link
                href="/capabilities"
                onClick={() => setActiveTab("capabilities")}
                className={activeTab === "capabilities" ? "active" : ""}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-5 h-5"
                >
                  <path
                    fillRule="evenodd"
                    d="M6.75 2.25A.75.75 0 0 1 7.5 3v1.5h9V3A.75.75 0 0 1 18 3v1.5h.75a3 3 0 0 1 3 3v11.25a3 3 0 0 1-3 3H5.25a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3H6V3a.75.75 0 0 1 .75-.75Zm13.5 9a1.5 1.5 0 0 0-1.5-1.5H5.25a1.5 1.5 0 0 0-1.5 1.5v7.5a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5v-7.5Z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Capabilities</span>
              </Link>

              {/* Tab 3: Workbench */}
              <Link
                href="/workbench"
                onClick={() => setActiveTab("workbench")}
                className={activeTab === "workbench" ? "active" : ""}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-5 h-5"
                >
                  <path d="M17.004 10.407c.138.435-.216.842-.672.842h-3.465a.75.75 0 0 1-.65-.375l-1.732-3c-.229-.396-.053-.907.393-1.004a5.252 5.252 0 0 1 6.126 3.537ZM8.12 8.464c.307-.338.838-.235 1.066.16l1.732 3a.75.75 0 0 1 0 .75l-1.732 3c-.229.397-.76.5-1.067.161A5.23 5.23 0 0 1 6.75 12a5.23 5.23 0 0 1 1.37-3.536ZM10.878 17.13c-.447-.098-.623-.608-.394-1.004l1.733-3.002a.75.75 0 0 1 .65-.375h3.465c.457 0 .81.407.672.842a5.252 5.252 0 0 1-6.126 3.539Z" />
                  <path
                    fillRule="evenodd"
                    d="M21 12.75a.75.75 0 1 0 0-1.5h-.783a8.22 8.22 0 0 0-.237-1.357l.734-.267a.75.75 0 1 0-.513-1.41l-.735.268a8.24 8.24 0 0 0-.689-1.192l.6-.503a.75.75 0 1 0-.964-1.149l-.6.504a8.3 8.3 0 0 0-1.054-.885l.391-.678a.75.75 0 1 0-1.299-.75l-.39.676a8.188 8.188 0 0 0-1.295-.47l.136-.77a.75.75 0 0 0-1.477-.26l-.136.77a8.36 8.36 0 0 0-1.377 0l-.136-.77a.75.75 0 1 0-1.477.26l.136.77c-.448.121-.88.28-1.294.47l-.39-.676a.75.75 0 0 0-1.3.75l.392.678a8.29 8.29 0 0 0-1.054.885l-.6-.504a.75.75 0 1 0-.965 1.149l.6.503a8.243 8.243 0 0 0-.689 1.192L3.8 8.216a.75.75 0 1 0-.513 1.41l.735.267a8.222 8.222 0 0 0-.238 1.356h-.783a.75.75 0 0 0 0 1.5h.783c.042.464.122.917.238 1.356l-.735.268a.75.75 0 0 0 .513 1.41l.735-.268c.197.417.428.816.69 1.191l-.6.504a.75.75 0 0 0 .963 1.15l.601-.505c.326.323.679.62 1.054.885l-.392.68a.75.75 0 0 0 1.3.75l.39-.679c.414.192.847.35 1.294.471l-.136.77a.75.75 0 0 0 1.477.261l.137-.772a8.332 8.332 0 0 0 1.376 0l.136.772a.75.75 0 1 0 1.477-.26l-.136-.771a8.19 8.19 0 0 0 1.294-.47l.391.677a.75.75 0 0 0 1.3-.75l-.393-.679a8.29 8.29 0 0 0 1.054-.885l.601.504a.75.75 0 0 0 .964-1.15l-.6-.503c.261-.375.492-.774.69-1.191l.735.267a.75.75 0 1 0 .512-1.41l-.734-.267c.115-.439.195-.892.237-1.356h.784Zm-2.657-3.06a6.744 6.744 0 0 0-1.19-2.053 6.784 6.784 0 0 0-1.82-1.51A6.705 6.705 0 0 0 12 5.25a6.8 6.8 0 0 0-1.225.11 6.7 6.7 0 0 0-2.15.793 6.784 6.784 0 0 0-2.952 3.489.76.76 0 0 1-.036.098A6.74 6.74 0 0 0 5.251 12a6.74 6.74 0 0 0 3.366 5.842l.009.005a6.704 6.704 0 0 0 2.18.798l.022.003a6.792 6.792 0 0 0 2.368-.004 6.704 6.704 0 0 0 2.205-.811 6.785 6.785 0 0 0 1.762-1.484l.009-.01.009-.01a6.743 6.743 0 0 0 1.18-2.066c.253-.707.39-1.469.39-2.263a6.74 6.74 0 0 0-.408-2.309Z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Workbench</span>
              </Link>
            </nav>
          </div>

          {/* Top-Right: Launch Button (hidden on /workbench while preserving grid balance) */}
          <div className="w-12 md:w-32 flex items-center justify-end">
            {!isWorkbench && (
              <div className="hidden md:flex pointer-events-auto items-center">
                <FlightButton
                  text="Launch"
                  sentText="Launching..."
                  variant="primary"
                  size="sm"
                  href="/workbench"
                />
              </div>
            )}
          </div>
        </div>
      </header>

      <style jsx global>{`
        .tectra-glass-menu {
          width: 100%;
          min-width: 290px;
          max-width: 390px;
          backdrop-filter: blur(20px) saturate(160%) contrast(120%);
          -webkit-backdrop-filter: blur(20px) saturate(160%) contrast(120%);
          background: rgba(7, 14, 28, 0.72);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow:
            0 12px 35px -5px rgba(0, 0, 0, 0.8),
            0 0 15px rgba(0, 240, 255, 0.08);
          padding: 5px;
          border-radius: 99rem;
          display: flex;
          justify-content: center;
          gap: 6px;
          position: relative;
          user-select: none;
        }

        .tectra-glass-menu::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          box-shadow:
            inset 1.5px 1.5px 3px -1px rgba(255, 255, 255, 0.4),
            inset -1.5px -1.5px 3px 1px rgba(0, 240, 255, 0.12),
            inset 0 -1px 0 rgba(255, 255, 255, 0.15);
          pointer-events: none;
          z-index: 2;
        }

        .tectra-glass-menu a {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          flex: 1 1 0;
          min-width: 0;
          color: rgba(255, 255, 255, 0.75);
          text-decoration: none;
          padding: 6px 4px;
          border-radius: 999rem;
          -webkit-tap-highlight-color: transparent;
          transition:
            background 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
            color 0.2s ease,
            transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
            box-shadow 0.2s ease;
          position: relative;
          z-index: 3;
        }

        .tectra-glass-menu a span {
          font-size: 0.7rem;
          font-weight: 600;
          line-height: 1;
          margin-top: 3px;
          font-family: var(--font-jetbrains-mono), monospace;
          letter-spacing: -0.01em;
        }

        .tectra-glass-menu a:hover {
          background-color: rgba(255, 255, 255, 0.12);
          box-shadow:
            inset 1px 1px 3px rgba(255, 255, 255, 0.3),
            0 2px 10px rgba(0, 240, 255, 0.15);
          transform: translateY(-1px);
          color: #ffffff;
        }

        .tectra-glass-menu a.active {
          background: rgba(255, 255, 255, 0.18);
          box-shadow:
            inset 1px 1px 3px rgba(255, 255, 255, 0.5),
            0 4px 18px rgba(0, 240, 255, 0.25);
          color: #ffffff;
        }

        .tectra-glass-menu a:active {
          transform: scale(0.96);
        }
      `}</style>
    </>
  );
}