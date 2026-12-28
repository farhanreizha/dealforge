import type { Metadata } from "next";
import { Bricolage_Grotesque, JetBrains_Mono, Public_Sans } from "next/font/google";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

const bricolageDisplay = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "DealForge — Creator & Brand Sponsorship Deal Room",
  description:
    "Unified 4-role sponsorship Deal Room for Creators, Brand Admins, Campaign Managers, and Finance — with Media Kit snapshots, timestamped revisions, QR-verifiable MoUs, and milestone-gated IDR payouts.",
  openGraph: {
    title: "DealForge — Creator & Brand Sponsorship Deal Room",
    description:
      "Manage creator sponsorships from pitch to verified IDR payout in one role-gated Deal Room with QR-verifiable MoUs and timestamped draft revisions.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DealForge — Creator & Brand Sponsorship Deal Room",
    description:
      "One role-gated Deal Room from creator pitch to milestone-verified IDR payout.",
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
      className={`${bricolageDisplay.variable} ${publicSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="antialiased">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
