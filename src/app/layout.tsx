import type { Metadata } from "next";
import { Inter, Barlow_Condensed } from "next/font/google";
import "flag-icons/css/flag-icons.min.css";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const barlow = Barlow_Condensed({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-game",
});

export const metadata: Metadata = {
  title: "13-0 | Champions League Draft",
  description: "Build your dream XI from real Champions League squads. Draft legends, pick your formation, and go unbeaten across 13 matches.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${barlow.variable} font-sans antialiased text-white min-h-screen`}
      >
        {children}
      </body>
    </html>
  );
}
