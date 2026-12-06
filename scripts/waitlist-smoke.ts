import { eq } from "drizzle-orm";
import { env } from "../lib/config/env";
import { db } from "../lib/db";
import { waitlistSignups } from "../lib/db/schema";
import { waitlistNotifications, waitlistStore } from "../lib/waitlist/runtime";
import { waitlistSchema } from "../lib/waitlist/validation";

// Deliberately one identifiable, idempotent production verification record.
// No email goes to the applicant. The notification goes to the founders.
async function main() {
  if (env.WAITLIST_MODE !== "database") throw new Error("DatabaseModeRequired");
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
main().then(() => process.exit(0)).catch(() => {
  console.error("Launch verification failed. Check database connectivity, migration status, and Azure email configuration. No credentials or applicant details are logged.");
  process.exit(1);
});
