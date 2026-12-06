import "server-only";
import { waitlistDb } from "@/lib/waitlist/db";
import { createWaitlistStore } from "@/lib/waitlist/store";
import { createNotificationProcessor } from "@/lib/waitlist/notifications";
import { createEmailSender } from "@/lib/waitlist/email";
import { EmailClient } from "@azure/communication-email";
import { env } from "@/lib/config/env";
import { SITE } from "@/lib/config/site";

export const waitlistStore = createWaitlistStore(waitlistDb);
export const waitlistNotifications = createNotificationProcessor(waitlistStore, async (job, checkpoint) => {
  const client = new EmailClient(env.ACS_CONNECTION_STRING, { retryOptions: { maxRetries: 2 } });
  await createEmailSender(client, env.EMAIL_FROM, SITE.contactEmail)(job, checkpoint);
});
