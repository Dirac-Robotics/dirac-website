import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { LaunchShell } from "@/components/diracsim/launch-shell";

const inter = localFont({ src: "../public/fonts/inter-latin-variable.woff2", variable: "--font-inter", display: "swap", weight: "100 900" });
const mono = localFont({ src: "../public/fonts/dm-mono-latin-400.woff2", variable: "--font-dm-mono", display: "swap", weight: "400" });
const syne = localFont({ src: "../public/fonts/syne-latin-variable.woff2", variable: "--font-syne", display: "swap", weight: "400 800" });

export const metadata: Metadata = {
  metadataBase: new URL("https://diracrobotics.com"),
  title: { default: "Dirac Robotics | A world where robots learn", template: "%s | Dirac Robotics" },
  description: "Turn video, robot CAD, and telemetry into simulation-ready robots, objects, and scenes. Join Sunflower 0.1 early access.",
  robots: { index: true, follow: true },
  openGraph: { type: "website", siteName: "Dirac Robotics", title: "Dirac Robotics | A world where robots learn", description: "Turn video, robot CAD, and telemetry into simulation-ready robots, objects, and scenes.", url: "https://diracrobotics.com" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${inter.variable} ${mono.variable} ${syne.variable}`}><body suppressHydrationWarning><LaunchShell>{children}</LaunchShell></body></html>;
}
