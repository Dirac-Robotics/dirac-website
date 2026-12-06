import type { Metadata } from "next";
import { SignupForm } from "@/components/diracsim/signup-form";

export const metadata: Metadata = {
  title: "Sunflower early access",
  description: "Request early access to Sunflower. Turn real-world data into simulation-ready robots, objects, and scenes.",
  alternates: { canonical: "/register" },
};

export default function RegisterPage() {
  return <main id="content" className="register-page"><section className="signup-dialog signup-inline"><SignupForm inline /></section></main>;
}
