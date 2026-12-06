import "server-only";
import { createHmac } from "node:crypto";
import { waitlistSchema } from "@/lib/waitlist/validation";
import { WaitlistRateLimitError, type WaitlistStore } from "@/lib/waitlist/store";

const MAX_BYTES = 4096;
class OversizeRequest extends Error {}
async function boundedBody(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BYTES) throw new OversizeRequest();
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) { await reader.cancel(); throw new OversizeRequest(); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks).toString("utf8");
}

export function createWaitlistHandler(deps: {
  store: Pick<WaitlistStore, "register">;
  siteUrl: string;
  hashSecret: string;
  afterSave: (id: string) => void;
}) {
  return async function POST(request: Request) {
    const respond = (body: object, status = 200, extra = {}) => Response.json(body, { status, headers: { "Cache-Control": "no-store", ...extra } });
    const configured = new URL(deps.siteUrl);
    const allowed = new Set([configured.origin]);
    if (configured.hostname === "diracrobotics.com") allowed.add("https://www.diracrobotics.com");
    const origin = request.headers.get("origin");
    if ((origin && !allowed.has(origin)) || request.headers.get("sec-fetch-site") === "cross-site") {
      return respond({ error: "Please submit this form from the Dirac website." }, 403);
    }
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      return respond({ error: "Expected a JSON request." }, 415);
    }
    try {
      const parsed = waitlistSchema.safeParse(JSON.parse(await boundedBody(request)));
      if (!parsed.success) return respond({ error: parsed.error.issues[0].message }, 400);
      const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
      const hash = (value: string) => createHmac("sha256", deps.hashSecret).update(value).digest("hex");
      const record = await deps.store.register(parsed.data, [
        { key: `waitlist:ip:${hash(ip)}`, limit: 10, windowSeconds: 3600 },
        { key: `waitlist:email:${hash(parsed.data.email)}`, limit: 3, windowSeconds: 3600 },
      ]);
      // Success means the durable row exists. A notification failure must not
      // turn an already-saved signup into a misleading error/repeated signup.
      try { deps.afterSave(record.id); } catch { console.error("[waitlist] Immediate delivery deferred to worker"); }
      return respond({ ok: true });
    } catch (error) {
      if (error instanceof WaitlistRateLimitError) return respond({ error: "Please try again later." }, 429, { "Retry-After": String(error.retryAfterSeconds) });
      if (error instanceof OversizeRequest) return respond({ error: "Request too large." }, 413);
      if (error instanceof SyntaxError) return respond({ error: "Please check your details." }, 400);
      console.error("[waitlist] Could not save request");
      return respond({ error: "We couldn’t save your request. Please try again." }, 503);
    }
  };
}
