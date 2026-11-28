import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { site } from "@/config/site";

// Interface: IBM Plex Sans (exact, workshop-plain). Headlines: Bricolage Grotesque (a shop-sign voice with optical sizes).
const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["opsz"], display: "swap" });

// viewport-fit=cover lets pages use the device safe-area insets. Pinch zoom stays enabled (accessibility).
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d1513" };

export const metadata: Metadata = {
  metadataBase: new URL(site.baseUrl),
  title: { default: "Fixit | Mobile repair and accessories in Kamoki", template: "%s | Fixit" },
  description: "Phone repairs, chargers, cases and mobile accessories with clear prices and WhatsApp support.",
  openGraph: { siteName: "Fixit", type: "website", locale: "en_PK" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${plex.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
