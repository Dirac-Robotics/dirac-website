import type { Metadata } from "next";
import { LaunchPage } from "@/components/diracsim/launch-page";
export const metadata: Metadata = { alternates: { canonical: "/" } };
export default function HomePage() { return <LaunchPage />; }
