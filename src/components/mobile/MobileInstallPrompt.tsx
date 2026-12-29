"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "tectra_install_dismissed_at";
const DISMISS_MS = 14 * 24 * 60 * 60 * 1000;

export default function MobileInstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [showHow, setShowHow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore silent SW registration failures on unsupported contexts
      });
    }

    const nav = navigator as Navigator & { standalone?: boolean };
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      nav.standalone === true;
    if (isStandalone) return;

    try {
      const dismissedRaw = window.localStorage.getItem(DISMISS_KEY);
      if (dismissedRaw) {
        const elapsed = Date.now() - Number(dismissedRaw);
        if (Number.isFinite(elapsed) && elapsed < DISMISS_MS) return;
      }
    } catch {
      // Ignore storage access errors
    }

    const ua = navigator.userAgent || "";
    const iosDetected = /iPad|iPhone|iPod/.test(ua);
    const timer = window.setTimeout(() => {
      setIsIos(iosDetected);
      setVisible(true);
    }, 1200);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setVisible(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (!visible) return null;

  const handleDismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage access errors
    }
    setVisible(false);
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setVisible(false);
      }
    } finally {
      setDeferredPrompt(null);
    }
  };

  const fallbackSubtitle = isIos
    ? "Tap Share → Add to Home Screen"
    : "Tap Chrome menu ⋮ → Add to Home screen";

  return (
    <div className="lg:hidden rounded-2xl border border-white/12 bg-zinc-950/92 backdrop-blur-xl px-3.5 py-2.5 shadow-lg space-y-2">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon-192.png"
            alt="TECTRA App Icon"
            className="w-8 h-8 rounded-lg border border-white/10 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white leading-tight truncate">
              Add TECTRA as an App
            </div>
            <div className="text-[0.65625rem] text-zinc-400 leading-tight mt-0.5">
              {deferredPrompt
                ? "Full-screen access from your home screen"
                : fallbackSubtitle}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {deferredPrompt ? (
            <button
              type="button"
              onClick={handleInstall}
              className="rounded-full bg-white text-zinc-950 px-3 py-1 text-[0.6875rem] font-semibold active:bg-zinc-200 transition-colors whitespace-nowrap"
            >
              Install
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowHow((v) => !v)}
              className="rounded-full border border-white/15 bg-white/[0.06] text-zinc-200 px-2.5 py-1 text-[0.65625rem] font-mono active:bg-white/[0.12] transition-colors whitespace-nowrap"
            >
              How
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="p-1 rounded-full text-zinc-400 active:bg-white/10 active:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!deferredPrompt && showHow && (
        <div className="text-[0.65625rem] font-mono text-zinc-300 pt-2 border-t border-white/[0.07] leading-snug">
          {isIos
            ? "In Safari, tap the Share square at the bottom, then choose Add to Home Screen."
            : "In Chrome, open the top-right ⋮ menu and select Install app or Add to Home screen."}
        </div>
      )}
    </div>
  );
}
