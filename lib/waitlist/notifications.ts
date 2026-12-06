import "server-only";
import type { PendingNotification, WaitlistStore } from "@/lib/waitlist/store";

export class NotificationRejectedError extends Error {
  constructor(public code: string) { super(code); }
}
export type NotificationSender = (job: PendingNotification, checkpoint: (state: string) => Promise<void>) => Promise<void>;

export function createNotificationProcessor(store: WaitlistStore, send: NotificationSender) {
  async function processOne(id?: string) {
    const job = await store.claim(id);
    if (!job) return "empty" as const;
    try {
      await send(job, state => store.checkpoint(job, state));
      await store.sent(job);
      return "sent" as const;
    } catch (error) {
      const raw = error && typeof error === "object" && "code" in error ? String(error.code) : "DeliveryUnavailable";
      const code = /^[a-zA-Z0-9_.-]{1,100}$/.test(raw) ? raw : "DeliveryUnavailable";
      await store.retry(job, code, error instanceof NotificationRejectedError);
      // No names, addresses, provider response bodies, or credentials in logs.
      console.error("[waitlist] Notification queued for retry", { id: job.id, code });
      return "retry" as const;
    }
  }
  return {
    processOne,
    async drain(limit = 10) {
      let sent = 0, retry = 0;
      for (let i = 0; i < limit; i++) {
        const result = await processOne();
        if (result === "empty") break;
        if (result === "sent") sent++; else retry++;
      }
      await store.cleanupRateLimits();
      return { sent, retry };
    },
  };
}
