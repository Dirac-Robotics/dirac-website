import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/config/env";
import * as schema from "@/lib/db/schema";

const globalForWaitlist = globalThis as typeof globalThis & { waitlistPg?: ReturnType<typeof postgres> };
const client = globalForWaitlist.waitlistPg ?? postgres(env.WAITLIST_DATABASE_URL || env.DATABASE_URL, {
  prepare: false, max: 5, connect_timeout: 10, idle_timeout: 20,
});
globalForWaitlist.waitlistPg = client;
export const waitlistDb = drizzle(client, { schema });
