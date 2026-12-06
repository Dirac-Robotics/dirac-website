import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { env } from "../lib/config/env";
import { waitlistDb as db } from "../lib/waitlist/db";
import { waitlistSignups } from "../lib/db/schema";
import { waitlistNotifications, waitlistStore } from "../lib/waitlist/runtime";
import { waitlistSchema } from "../lib/waitlist/validation";

// Deliberately one identifiable, idempotent production verification record.
// No email goes to the applicant. The notification goes to the founders.
let phase = "database connection";
async function main() {
  if (env.WAITLIST_MODE !== "database") throw new Error("DatabaseModeRequired");
  await db.execute(sql`SELECT 1`);
  console.log("Database connection verified.");
  if (process.argv.includes("--migrate")) {
    phase = "database migration";
    await migrate(db, { migrationsFolder: "./lib/db/migrations" });
    console.log("Additive migrations verified.");
  }
  phase = "signup storage and email notification";
  const saved = await waitlistStore.register(waitlistSchema.parse({
    name: "Website launch verification (test)",
    email: "founders+sunflower-launch-check@diracrobotics.com",
    company: "Dirac Robotics - automated launch check",
  }), []);
  const outcome = await waitlistNotifications.processOne(saved.id);
  const [row] = await db.select({ id: waitlistSignups.id, sentAt: waitlistSignups.notificationSentAt })
    .from(waitlistSignups).where(eq(waitlistSignups.id, saved.id));
  if (!row?.sentAt) throw new Error(`NotificationNotConfirmed:${outcome}`);
  console.log("Verified: early access request persisted and Azure email service accepted the founders notification.");
  console.log(`Verification record: ${row.id}`);
}
main().then(() => process.exit(0)).catch(error => {
  const cause = error?.cause ?? error;
  const code = /^[a-zA-Z0-9_.-]{1,100}$/.test(String(cause?.code)) ? String(cause.code) : "Unavailable";
  const message = String(cause?.message || "");
  const reason = /tenant or user not found/i.test(message) ? "Database tenant or user not found"
    : /password authentication failed/i.test(message) ? "Database credentials rejected"
    : /already exists/i.test(message) ? "Schema already exists without the expected migration history"
    : /getaddrinfo|ENOTFOUND|ECONNREFUSED|timed out/i.test(message) ? "Database endpoint unreachable"
    : /NotificationNotConfirmed/i.test(message) ? "Founders email was not confirmed"
    : "Service check failed";
  console.error(JSON.stringify({ phase, code, reason }));
  process.exit(1);
});
