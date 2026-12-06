import "server-only";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/lib/db/schema";
import type { WaitlistInput } from "@/lib/waitlist/validation";

export class WaitlistRateLimitError extends Error {
  constructor(public retryAfterSeconds: number) { super("Too many requests"); }
}
export type RateBucket = { key: string; limit: number; windowSeconds: number };
export type PendingNotification = {
  id: string; name: string; email: string; company: string; attempts: number;
  lease: string; operationId: string; resumeState: string | null;
};

export function createWaitlistStore(database: PostgresJsDatabase<typeof schema>) {
  return {
    async register(input: WaitlistInput, buckets: RateBucket[]) {
      return database.transaction(async tx => {
        // A fixed lock order avoids deadlocks; PostgreSQL serializes conflicting
        // UPSERTs. A rejected second bucket rolls back the first increment too.
        for (const bucket of [...buckets].sort((a, b) => a.key.localeCompare(b.key))) {
          const hit = await tx.execute(sql`
            INSERT INTO waitlist_rate_limits (bucket, hits, resets_at)
            VALUES (${bucket.key}, 1, now() + ${bucket.windowSeconds} * interval '1 second')
            ON CONFLICT (bucket) DO UPDATE SET
              hits = CASE WHEN waitlist_rate_limits.resets_at <= now() THEN 1 ELSE waitlist_rate_limits.hits + 1 END,
              resets_at = CASE WHEN waitlist_rate_limits.resets_at <= now()
                THEN now() + ${bucket.windowSeconds} * interval '1 second' ELSE waitlist_rate_limits.resets_at END
            WHERE waitlist_rate_limits.resets_at <= now() OR waitlist_rate_limits.hits < ${bucket.limit}
            RETURNING bucket
          `);
          if (!hit.length) {
            const [row] = await tx.select({ resetsAt: schema.waitlistRateLimits.resetsAt })
              .from(schema.waitlistRateLimits).where(eq(schema.waitlistRateLimits.bucket, bucket.key));
            throw new WaitlistRateLimitError(Math.max(1, Math.ceil(((row?.resetsAt.getTime() ?? Date.now()) - Date.now()) / 1000)));
          }
        }
        const [created] = await tx.insert(schema.waitlistSignups)
          .values({ email: input.email, name: input.name, company: input.company })
          .onConflictDoNothing({ target: schema.waitlistSignups.email }).returning({ id: schema.waitlistSignups.id });
        if (created) return created;
        // Repeated requests never overwrite the original person or enqueue a
        // second email. The public response doesn't disclose membership.
        const [existing] = await tx.select({ id: schema.waitlistSignups.id })
          .from(schema.waitlistSignups).where(eq(schema.waitlistSignups.email, input.email));
        if (!existing) throw new Error("Waitlist record unavailable");
        return existing;
      });
    },

    async claim(id?: string): Promise<PendingNotification | undefined> {
      const lease = randomUUID();
      const rows = await database.execute(sql`
        WITH candidate AS (
          SELECT id FROM waitlist_signups
          WHERE notification_sent_at IS NULL AND notification_after <= now()
            AND (notification_lease_until IS NULL OR notification_lease_until < now())
            ${id ? sql`AND id = ${id}::uuid` : sql``}
          ORDER BY notification_after, created_at
          FOR UPDATE SKIP LOCKED LIMIT 1
        )
        UPDATE waitlist_signups AS signup SET notification_lease = ${lease}::uuid,
          notification_lease_until = now() + interval '2 minutes',
          notification_attempts = notification_attempts + 1
        FROM candidate WHERE signup.id = candidate.id
        RETURNING signup.id, signup.name, signup.email, signup.company,
          notification_attempts AS attempts, notification_lease AS lease,
          notification_operation_id AS "operationId", notification_resume_state AS "resumeState"
      `);
      return rows[0] as PendingNotification | undefined;
    },

    async checkpoint(job: PendingNotification, resumeState: string) {
      const result = await database.execute(sql`
        UPDATE waitlist_signups SET notification_resume_state = ${resumeState}
        WHERE id = ${job.id}::uuid AND notification_lease = ${job.lease}::uuid RETURNING id
      `);
      if (!result.length) throw new Error("Notification lease expired");
    },

    async sent(job: PendingNotification) {
      await database.execute(sql`
        UPDATE waitlist_signups SET notification_sent_at = now(), notification_last_error = NULL,
          notification_resume_state = NULL, notification_lease = NULL, notification_lease_until = NULL
        WHERE id = ${job.id}::uuid AND notification_lease = ${job.lease}::uuid
      `);
    },

    async retry(job: PendingNotification, code: string, restart: boolean) {
      const delay = Math.min(3600, 60 * 2 ** Math.min(job.attempts - 1, 6));
      await database.execute(sql`
        UPDATE waitlist_signups SET notification_after = now() + ${delay} * interval '1 second',
          notification_last_error = ${code.slice(0, 100)}, notification_lease = NULL, notification_lease_until = NULL,
          notification_resume_state = CASE WHEN ${restart} THEN NULL ELSE notification_resume_state END,
          notification_operation_id = CASE WHEN ${restart} THEN ${randomUUID()}::uuid ELSE notification_operation_id END
        WHERE id = ${job.id}::uuid AND notification_lease = ${job.lease}::uuid
      `);
    },

    async cleanupRateLimits() {
      await database.execute(sql`DELETE FROM waitlist_rate_limits WHERE resets_at < now() - interval '1 day'`);
    },
  };
}
export type WaitlistStore = ReturnType<typeof createWaitlistStore>;
