import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const bricolageDisplay = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
      className={`${bricolageDisplay.variable} ${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
