import type { Metadata } from "next";
import AnalyticsBeacon from "@/components/analytics-beacon";
import type { ReactElement } from "react";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import { SITE_URL } from "@/lib/site";
import Navbar from "@/components/layout/nav";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Techno-aiMBiAtion 2027 | OPJU Raigarh's annual fest, 16–18 February",
  description: "Techno-aiMBiAtion 2027 (earlier Technorollix) is the techno-cultural fest of O.P. Jindal University, Raigarh: 16 events, robotics, coding, dance and live music, 16–18 February 2027.",
  metadataBase: new URL(SITE_URL),
  verification: { google: "jbqDJeYYrNg2uWgxfgSuIZpg9N7X51cw_5AssVgyh4U" }, // Search Console ownership: keep, or access is lost
  alternates: { canonical: "./" }, // each page's own address
  // No title/description here: Next fills them from each page.
  openGraph: { type: "website", siteName: "Techno-aiMBiAtion 2027", locale: "en_IN", url: "./",
    images: [{ url: "/images/brand/share.jpg", width: 1200, height: 630, alt: "Techno-aiMBiAtion '27 at O.P. Jindal University, Raigarh, 16–18 February 2027" }] },
  twitter: { card: "summary_large_image" },
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps): ReactElement {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`min-h-screen bg-background text-foreground ${inter.variable} ${inter.className}`}>
        <Navbar />
        <main className="site-main pt-16">{children}</main>
        <Toaster />
        <AnalyticsBeacon />
      </body>
    </html>
  );
}
