import type { Metadata } from "next";
export const metadata: Metadata = { robots: { index: false, follow: false }, alternates: { canonical: "/" } };
import { LaunchPage } from "@/components/diracsim/launch-page";
export default function VisionPage() { return <LaunchPage />; }
