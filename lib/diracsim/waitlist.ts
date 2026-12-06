import "server-only";
import { mkdir, readFile, readdir, writeFile, rename } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { z } from "zod";
import { env } from "@/lib/config/env";
import { waitlistSchema } from "@/lib/waitlist/validation";
export { waitlistSchema } from "@/lib/waitlist/validation";

// Intentionally local-only. A live launch must use durable storage and authenticated review.
const directory = path.join(process.cwd(), ".local-preview", "waitlist");
export type WaitlistEntry = { id: string; name: string; email: string; company: string; status: "pending" | "approved"; createdAt: string; approvedAt?: string; invitation?: { subject: string; text: string; delivery: "preview-only" } };
export function localPreviewOnly() { return process.env.NODE_ENV === "development" && env.WAITLIST_MODE === "preview"; }
export function allowedLocalRequest(request: Request) {
  if (!localPreviewOnly()) return false;
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  const loopback = (hostname: string) => ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  // Next's development server can canonicalize the URL to localhost while the
  // browser uses 127.0.0.1. Both must still resolve to this local preview port.
  try {
    const host = new URL(`http://${request.headers.get("host") || url.host}`);
    const source = origin ? new URL(origin) : host;
    return loopback(url.hostname) && loopback(host.hostname) && loopback(source.hostname)
      && source.port === host.port && request.headers.get("sec-fetch-site") !== "cross-site";
  } catch { return false; }
}
export async function saveRequest(input: z.infer<typeof waitlistSchema>) {
  if (!localPreviewOnly()) throw new Error("Local preview only");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const id = createHash("sha256").update(input.email).digest("hex");
  const entry: WaitlistEntry = { id, name: input.name, email: input.email, company: input.company, status: "pending", createdAt: new Date().toISOString() };
  try { await writeFile(path.join(directory, `${id}.json`), JSON.stringify(entry, null, 2), { flag: "wx", mode: 0o600 }); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
  return { id };
}
export async function readRequests(): Promise<WaitlistEntry[]> {
  if (!localPreviewOnly()) return [];
  try { const names = await readdir(directory); return (await Promise.all(names.filter(n => /^[a-f0-9]{64}\.json$/.test(n)).map(async name => JSON.parse(await readFile(path.join(directory, name), "utf8")) as WaitlistEntry))).sort((a,b) => b.createdAt.localeCompare(a.createdAt)); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return []; throw error; }
}
let reviewQueue: Promise<unknown> = Promise.resolve();
export function approveRequest(id: string) {
  const task = reviewQueue.then(async () => {
    if (!localPreviewOnly() || !/^[a-f0-9]{64}$/.test(id)) throw new Error("Invalid request");
    const entries = await readRequests(); const entry = entries.find(e => e.id === id);
    if (!entry) throw new Error("Request not found");
    if (entry.status === "approved") return entry;
    if (entries.filter(e => e.status === "approved").length >= 100) throw new Error("The initial cohort of 100 is full.");
    entry.status = "approved"; entry.approvedAt = new Date().toISOString();
    entry.invitation = { subject: "Your Sunflower 0.1 early access is approved", text: `Hi ${entry.name},\n\nYour request to join Sunflower 0.1 early access has been approved.\n\nWe’ll be in touch with setup instructions so you can start bringing your robot and scene data into simulation.\n\nThe Dirac Robotics team`, delivery: "preview-only" };
    // Derive the filename from the stored email, never the request's path-like ID.
    const storedId = createHash("sha256").update(entry.email).digest("hex");
    const file = path.join(directory, `${storedId}.json`); const temp = `${file}.tmp`;
    await writeFile(temp, JSON.stringify(entry, null, 2), { mode: 0o600 }); await rename(temp, file);
    return entry;
  });
  reviewQueue = task.catch(() => undefined); return task;
}
