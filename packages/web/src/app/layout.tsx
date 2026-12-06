import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://leash.ifeelsam.dev";
const TITLE = "Leash · onchain spending limits for AI agents";
const DESC = "The chain holds the leash. A vault enforces an AI agent's spending limits onchain, live on Tachi Signet and Hedera. Look up what an agent did, what it was refused, and verify its reasoning.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESC,
  icons: { icon: "/brand/leash-mark.svg" },
  openGraph: { title: TITLE, description: DESC, url: SITE, siteName: "Leash", type: "website", images: [{ url: "/og.png", width: 1200, height: 630, alt: "Leash: the chain holds the leash" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: ["/og.png"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${serif.variable}`}>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
