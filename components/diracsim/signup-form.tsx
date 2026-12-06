"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Dialog } from "radix-ui";
import { ArrowRight, ArrowUpRight, Check, LoaderCircle } from "lucide-react";
import { GlassLens } from "@/components/diracsim/glass-lens";

// The homepage dialog and printed-QR registration page share one submission flow.
export function SignupForm({ inline = false, onDone }: { inline?: boolean; onDone?: () => void }) {
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [error, setError] = useState("");
  const Title = inline ? "h1" : Dialog.Title;
  const Description = inline ? "p" : Dialog.Description;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    const data = new FormData(event.currentTarget);
    setError("");
    setStatus("submitting");
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
        signal: AbortSignal.timeout(20_000),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Please try again in a moment.");
      setStatus("success");
    } catch (err) {
      setError(err instanceof Error && err.name === "Error" ? err.message : "We couldn’t confirm your request. Please try again.");
      setStatus("idle");
    }
  }

  return <>
    <div className="signup-product">Sunflower 0.1</div>
    {status === "success" ? <div className="signup-success" role="status">
      <div className="success-mark"><Check size={30} /></div>
      <Title>You’re on the list</Title>
      <Description>We’ll email you once you’re approved.</Description>
      {inline ? <Link className="launch-button primary" href="/"><GlassLens /><span>Back to Dirac</span><ArrowRight size={17} /></Link> : <button className="launch-button primary" onClick={onDone}><GlassLens /><span>Done</span><ArrowRight size={17} /></button>}
    </div> : <>
      <Title>Join early access</Title>
      <Description className="sr-only">Request access to Sunflower 0.1.</Description>
      <form onSubmit={submit} aria-busy={status === "submitting"}>
        <div className="signup-fields">
          <div className="signup-field">
            <label htmlFor="signup-name">Name</label>
            <input id="signup-name" name="name" autoComplete="name" required minLength={2} maxLength={100} />
          </div>
          <div className="signup-field">
            <label htmlFor="signup-email">Email</label>
            <input id="signup-email" name="email" type="email" autoComplete="email" required maxLength={254} />
          </div>
          <div className="signup-field">
            <label htmlFor="signup-company">Company or lab</label>
            <input id="signup-company" name="company" autoComplete="organization" required minLength={2} maxLength={160} />
          </div>
        </div>
        <div className="honeypot" aria-hidden="true"><label htmlFor="signup-website">Website</label><input id="signup-website" name="website" tabIndex={-1} autoComplete="off" /></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="launch-button primary" type="submit" disabled={status === "submitting"}><GlassLens /><span>{status === "submitting" ? "Saving…" : "Request access"}</span>{status === "submitting" ? <LoaderCircle className="spinner" size={17} /> : <ArrowUpRight size={17} />}</button>
      </form>
    </>}
  </>;
}
