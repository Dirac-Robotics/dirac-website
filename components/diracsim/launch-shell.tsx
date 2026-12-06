"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { createContext, useContext, useRef, useState } from "react";
import { Dialog } from "radix-ui";
import { ArrowUpRight, X } from "lucide-react";
import { GlassLens } from "@/components/diracsim/glass-lens";
import { LaunchFooter } from "@/components/diracsim/launch-footer";
import { SignupForm } from "@/components/diracsim/signup-form";
import { SITE } from "@/lib/config/site";

const SignupContext = createContext<() => void>(() => {});

export function EarlyAccessButton({ children = "Join early access", className = "", variant = "primary" }: { children?: React.ReactNode; className?: string; variant?: "primary" | "outline" }) {
  const open = useContext(SignupContext);
  return <button className={`launch-button ${variant} ${className}`} onClick={open}><GlassLens /><span>{children}</span><ArrowUpRight size={18} aria-hidden /></button>;
}

export function Brand() {
  return <Link href="/" aria-label="Dirac Robotics home" className="launch-brand"><Image src="/brands/dirac-mark.png" alt="" width={32} height={32} /><span>DIRAC ROBOTICS</span></Link>;
}

export function LaunchShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/" || pathname === "/vision";
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const requestAccess = () => {
    opener.current = document.activeElement as HTMLElement;
    setOpen(true);
  };

  return <SignupContext.Provider value={requestAccess}>
    <div className={`site-frame${isHome ? " immersive" : ""}`}>
      <a className="skip-link" href="#content">Skip to content</a>
      <header className="launch-header">
        <Brand />
        <nav aria-label="Main navigation">
          <a href={SITE.bookingUrl} aria-label="Schedule a demo"><span className="demo-label-desktop">Schedule a demo</span><span className="demo-label-mobile">Book a demo</span><ArrowUpRight size={14} aria-hidden /></a>
        </nav>
      </header>
      {children}
      <LaunchFooter />
    </div>
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="signup-overlay" />
        <Dialog.Content className="signup-dialog" onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus(); }}>
          <Dialog.Close className="dialog-close" aria-label="Close early access form"><X size={20} /></Dialog.Close>
          <SignupForm onDone={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </SignupContext.Provider>;
}
