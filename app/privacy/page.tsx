import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Dirac handles early access requests and contact details.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <main id="content" className="research-page">
    <Link href="/" className="text-sm underline underline-offset-4">← Back to Dirac</Link>
    <div className="mt-12 max-w-3xl space-y-8">
      <h1 className="text-4xl md:text-6xl">Your privacy</h1>
      <section><h2 className="mb-3 text-2xl">Early access</h2><p>We collect your name, email, and company or lab to review your request for Sunflower and contact you about access. We save these details in our database and email them to the Dirac founders. Signing up does not automatically create a platform account.</p></section>
      <section><h2 className="mb-3 text-2xl">Storage and retention</h2><p>Only authorized team members and our infrastructure providers can access signup records. We keep requests while the early access programme is active or until you ask us to remove them. Hashed network and email identifiers are briefly retained to limit spam. We do not sell your details.</p></section>
      <section><h2 className="mb-3 text-2xl">Your choices</h2><p>For correction or deletion, email <a href={`mailto:${SITE.contactEmail}`} className="underline underline-offset-4">{SITE.contactEmail}</a>. Booking a demo opens Cal.com, which handles scheduling under its own privacy terms.</p></section>
      <section><h2 className="mb-3 text-2xl">Previously submitted samples</h2><p>Earlier sample submissions may include contact details, project descriptions, and files. These remain private and are used only to review your project and respond. You can request their deletion at the same address.</p></section>
    </div>
  </main>;
}
