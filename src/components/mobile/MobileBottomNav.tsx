"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Activity, Layers } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Mission", icon: Compass, match: (p: string) => p === "/" },
  {
    href: "/workbench",
    label: "Workbench",
    icon: Activity,
    match: (p: string) => p.startsWith("/workbench"),
  },
  {
    href: "/capabilities",
    label: "Tech",
    icon: Layers,
    match: (p: string) => p.startsWith("/capabilities"),
  },
] as const;

export default function MobileBottomNav() {
  const pathname = usePathname() ?? "";

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 inset-x-0 h-24 z-40 lg:hidden bg-gradient-to-t from-[#030508] via-[#030508]/85 to-transparent"
      />
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-3 inset-x-3 z-50 lg:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="max-w-[460px] mx-auto rounded-2xl border border-white/12 bg-zinc-950/90 backdrop-blur-xl px-2 py-1.5 grid grid-cols-3 gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon, match }) => {
            const isActive = match(pathname);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl transition-colors ${
                  isActive
                    ? "bg-white/[0.08] text-white"
                    : "text-zinc-400 active:bg-white/[0.04] hover:text-zinc-200"
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={isActive ? 2.2 : 1.75} />
                <span className="text-[0.65625rem] font-medium tracking-tight leading-none">
                  {label}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-5 h-[2px] rounded-full mt-0.5 transition-opacity ${
                    isActive ? "bg-[#00F0FF] opacity-100" : "opacity-0"
                  }`}
                />
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
