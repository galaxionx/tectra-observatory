// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import PageTransitionLoader from "@/components/ui/PageTransitionLoader";
import MobileBottomNav from "@/components/mobile/MobileBottomNav";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#030508",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://tectra-observatory.vercel.app"
  ),
  title: "TECTRA | Seeing through the crust. Dancing with the SARs.",
  description:
    "TECTRA V6 planetary geodetic observatory fusing 4-channel NISAR L-band, Sentinel-1C/D C-band, continuous-time BiGRU v4, and live regional micro-seismicity for NASA Space Apps 2026.",
  appleWebApp: {
    capable: true,
    title: "TECTRA",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/tectra-logo.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/icon-192.png",
    apple: "/icon-192.png",
  },
  openGraph: {
    title: "TECTRA | Seeing through the crust. Dancing with the SARs.",
    description:
      "TECTRA V6 planetary geodetic observatory fusing 4-channel NISAR L-band, Sentinel-1C/D C-band, continuous-time BiGRU v4, and live regional micro-seismicity for NASA Space Apps 2026.",
    url: "/",
    siteName: "TECTRA",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "TECTRA — Planetary Geodetic Observatory",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TECTRA | Seeing through the crust. Dancing with the SARs.",
    description:
      "TECTRA V6 planetary geodetic observatory fusing 4-channel NISAR L-band, Sentinel-1C/D C-band, continuous-time BiGRU v4, and live regional micro-seismicity for NASA Space Apps 2026.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} dark scroll-smooth`}
      suppressHydrationWarning
    >
      <body
        className="bg-[#030508] text-[#E2E8F0] antialiased selection:bg-[#FF2A36] selection:text-white overflow-x-hidden"
        suppressHydrationWarning
      >
        <PageTransitionLoader />
        {children}
        <div className="block lg:hidden">
          <MobileBottomNav />
        </div>
      </body>
    </html>
  );
}