import { eq } from "drizzle-orm";
import { env } from "../lib/config/env";
import { waitlistDb as db } from "../lib/waitlist/db";
import { waitlistSignups } from "../lib/db/schema";

// Read-only verification of a uniquely labelled submission made through the
// public form. The marker cannot select or print a real applicant's record.
async function main() {
  if (!env.WAITLIST_TEST_MARKER) throw new Error("MissingTestMarker");
  const email = `founders+sunflower-live-${env.WAITLIST_TEST_MARKER}@diracrobotics.com`;
  for (let attempt = 0; attempt < 12; attempt++) {
    const [row] = await db.select({
      id: waitlistSignups.id, name: waitlistSignups.name, company: waitlistSignups.company,
      createdAt: waitlistSignups.createdAt, sentAt: waitlistSignups.notificationSentAt,
    }).from(waitlistSignups).where(eq(waitlistSignups.email, email));
    if (!row) throw new Error("LiveSubmissionMissing");
    if (row.name !== "Live website integration test" || row.company !== "Dirac Robotics - test only") throw new Error("TestDetailsMismatch");
    if (row.createdAt.getTime() < Number(env.WAITLIST_TEST_MARKER) - 60_000) throw new Error("TestRecordTooOld");
    if (row.sentAt) {
      console.log(JSON.stringify({ result: "passed", requestId: row.id, savedAt: row.createdAt, emailAcceptedAt: row.sentAt }));
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  throw new Error("EmailNotYetConfirmed");
}
main().then(() => process.exit(0)).catch(error => {
  const safeCodes = ["MissingTestMarker", "LiveSubmissionMissing", "TestDetailsMismatch", "TestRecordTooOld", "EmailNotYetConfirmed"];
  console.error(safeCodes.includes(error?.message) ? error.message : "LiveVerificationUnavailable");
  process.exit(1);
});
