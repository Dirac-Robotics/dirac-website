import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import postgres from "postgres";
import { env } from "@/lib/config/env";

const globalDb = globalThis as typeof globalThis & {
  trackerSql?: ReturnType<typeof postgres>;
};
export const sql = (globalDb.trackerSql ??= postgres(
  env.WAITLIST_DATABASE_URL || env.DATABASE_URL,
  {
    prepare: false,
    max: 4,
    connect_timeout: 10,
    idle_timeout: 20,
  },
));
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const secret = createHash("sha256")
  .update("dirac-worktracker-session-v1\0")
  .update(env.AUTH_SECRET)
  .digest();
const sessionKey = "dirac_tracker_session",
  nonceKey = "dirac_tracker_challenge";
const cookie = {
  path: "/worktracker",
  httpOnly: true,
  secure: env.SITE_URL.startsWith("https://"),
  sameSite: "lax" as const,
};
export class TrackerError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api(action: () => Promise<Response>) {
  try {
    const response = await action();
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  } catch (error) {
    const status = error instanceof TrackerError ? error.status : 500;
    if (status === 500)
      console.error(
        "Work tracker request failed",
        error instanceof Error ? error.name : "unknown",
      );
    return Response.json(
      {
        error:
          error instanceof TrackerError
            ? error.message
            : "Workspace temporarily unavailable.",
      },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const allowed = new Set([
    new URL(env.SITE_URL).origin,
    "https://diracrobotics.com",
    "https://www.diracrobotics.com",
  ]);
  if (!origin || !allowed.has(origin))
    throw new TrackerError(403, "Use the tracker on the company site.");
}
export async function body(request: Request, max: number) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new TrackerError(415, "Expected JSON.");
  const stream = request.body?.getReader();
  if (!stream) throw new TrackerError(400, "Missing request body.");
  const parts: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await stream.read();
    if (done) break;
    length += value.length;
    if (length > max) {
      await stream.cancel();
      throw new TrackerError(413, "This update is too large.");
    }
    parts.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString("utf8"));
  } catch {
    throw new TrackerError(400, "Invalid JSON.");
  }
}
export async function member() {
  const token = (await cookies()).get(sessionKey)?.value;
  if (!token) throw new TrackerError(401, "Please sign in.");
  let sub: string | undefined;
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      issuer: "dirac-worktracker",
      audience: "tracker",
    });
    sub = payload.sub;
  } catch {
    throw new TrackerError(401, "Your session has expired.");
  }
  if (!sub) throw new TrackerError(401, "Please sign in.");
  const [user] =
    await sql`SELECT id FROM worktracker.members WHERE google_sub=${sub} AND active`;
  if (!user) throw new TrackerError(403, "Workspace access is disabled.");
  return Number(user.id);
}
async function clientId(): Promise<string | null> {
  const [row] =
    await sql`SELECT value FROM worktracker.config WHERE key='google_client'`;
  return row?.value || null;
}
export async function challenge() {
  const client = await clientId(),
    nonce = randomBytes(32).toString("hex");
  (await cookies()).set(nonceKey, nonce, { ...cookie, maxAge: 300 });
  return Response.json({ client, nonce });
}
export async function login(request: Request) {
  sameOrigin(request);
  const data = await body(request, 16000);
  const jar = await cookies(),
    nonce = jar.get(nonceKey)?.value,
    client = await clientId();
  if (!nonce || !client || typeof data?.credential !== "string")
    throw new TrackerError(400, "Restart Google sign-in.");
  const { payload } = await jwtVerify(data.credential, keys, {
    algorithms: ["RS256"],
    issuer: ["accounts.google.com", "https://accounts.google.com"],
    audience: client,
    requiredClaims: ["sub", "exp", "iat", "nonce"],
    maxTokenAge: "10m",
  }).catch(() => {
    throw new TrackerError(401, "Google sign-in could not be verified.");
  });
  const email =
    typeof payload.email === "string" ? payload.email.toLowerCase() : "";
  if (
    !payload.sub ||
    payload.nonce !== nonce ||
    payload.email_verified !== true ||
    payload.hd !== "diracrobotics.com" ||
    !email.endsWith("@diracrobotics.com")
  ) {
    throw new TrackerError(
      403,
      "Use your Dirac Robotics Google Workspace account.",
    );
  }
  const name = String(payload.name || email.split("@")[0]).slice(0, 150),
    sub = payload.sub;
  await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(7325104)`;
    const rows =
      await tx`SELECT * FROM worktracker.members WHERE google_sub=${sub} OR email=${email}`;
    if (
      rows.length > 1 ||
      rows.some((r) => !r.active || (r.google_sub && r.google_sub !== sub))
    )
      throw new TrackerError(403, "Contact the workspace administrator.");
    if (rows.length)
      await tx`UPDATE worktracker.members SET google_sub=${sub}, email=${email}, name=${name} WHERE id=${rows[0].id}`;
    else
      await tx`INSERT INTO worktracker.members (id,email,name,google_sub)
      SELECT COALESCE(max(id)+1,0),${email},${name},${sub} FROM worktracker.members`;
  });
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuer("dirac-worktracker")
    .setAudience("tracker")
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret);
  jar.set(sessionKey, token, { ...cookie, maxAge: 28800 });
  jar.set(nonceKey, "", { ...cookie, maxAge: 0 });
  return Response.json({ ok: true });
}
export async function logout(request: Request) {
  sameOrigin(request);
  (await cookies()).set(sessionKey, "", { ...cookie, maxAge: 0 });
  return Response.json({ ok: true });
}
