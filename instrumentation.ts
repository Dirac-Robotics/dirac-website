export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { env } = await import("@/lib/config/env");
    if (env.WAITLIST_MODE === "database" && env.WAITLIST_WORKER_ENABLED) {
      const { startWaitlistWorker } = await import("@/lib/waitlist/worker");
      startWaitlistWorker();
    }
  }
}
