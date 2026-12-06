import "server-only";
import { waitlistNotifications } from "@/lib/waitlist/runtime";

const worker = globalThis as typeof globalThis & { waitlistWorkerStarted?: boolean };

// The production Container App keeps at least one replica running. Database
// leases coordinate this loop, request-triggered sends, and multiple replicas.
export function startWaitlistWorker() {
  if (worker.waitlistWorkerStarted) return;
  worker.waitlistWorkerStarted = true;
  async function tick() {
    try { await waitlistNotifications.drain(10); }
    catch { console.error("[waitlist] Retry worker temporarily unavailable"); }
    finally { setTimeout(() => { void tick(); }, 30_000).unref(); }
  }
  setTimeout(() => { void tick(); }, 1000).unref();
}
