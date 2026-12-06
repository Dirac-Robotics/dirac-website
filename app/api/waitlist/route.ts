import { after } from "next/server";
import { env } from "@/lib/config/env";
import { allowedLocalRequest, localPreviewOnly, saveRequest } from "@/lib/diracsim/waitlist";
import { createWaitlistHandler } from "@/lib/waitlist/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (env.WAITLIST_MODE === "preview") {
    if (!localPreviewOnly() || !allowedLocalRequest(request)) {
      return Response.json({ error: "Signup preview is only available locally." }, { status: 503 });
    }
    return createWaitlistHandler({
      store: { register: saveRequest }, siteUrl: request.headers.get("origin") || new URL(request.url).origin,
      hashSecret: env.AUTH_SECRET, afterSave: () => {},
    })(request);
  }

  const { waitlistStore, waitlistNotifications } = await import("@/lib/waitlist/runtime");
  return createWaitlistHandler({
    store: waitlistStore, siteUrl: env.SITE_URL, hashSecret: env.AUTH_SECRET,
    afterSave: id => after(async () => {
      try { await waitlistNotifications.processOne(id); }
      catch { console.error("[waitlist] Immediate delivery deferred to worker"); }
    }),
  })(request);
}
