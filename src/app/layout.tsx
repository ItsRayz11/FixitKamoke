import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { site } from "@/config/site";

// Mona Sans (OFL) for titles and text: an engineered grotesk with a confident heavy weight. Geist Mono (OFL) for the
// readouts, prices in a readout, references and ticket numbers. Self-hosted variable files, latin subset.
const mona = localFont({ src: "./fonts/mona-sans-latin-standard-normal.woff2", variable: "--font-mona", weight: "200 900", display: "optional" });
const geistMono = localFont({ src: "./fonts/geist-mono-latin-wght-normal.woff2", variable: "--font-geist-mono", weight: "100 900", display: "optional" });

// viewport-fit=cover lets pages use the device safe-area insets. Pinch zoom stays enabled (accessibility).
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f4f5f2" };

export const metadata: Metadata = {
  metadataBase: new URL(site.baseUrl),
  title: { default: "Fixit | Mobile repair and accessories in Kamoki", template: "%s | Fixit" },
  description: "Phone repairs, chargers, cases and mobile accessories with clear prices and WhatsApp support.",
  openGraph: { siteName: "Fixit", type: "website", locale: "en_PK" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${mona.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
