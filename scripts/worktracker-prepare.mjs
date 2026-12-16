import postgres from "postgres";
import { readFile } from "node:fs/promises";

import { migratePersonalGoals } from "./worktracker-personal-migration.mjs";

const url = process.env.WAITLIST_DATABASE_URL || process.env.DATABASE_URL;
if (!url) throw new Error("Tracker database URL is missing");
const sql = postgres(url, { max: 1, prepare: false, connect_timeout: 15 });
try {
  const schema = await readFile(
    new URL("../lib/worktracker/schema.sql", import.meta.url),
    "utf8",
  );
  const roster = JSON.parse(process.env.WORKTRACKER_MEMBERS || "[]");
  await sql.begin(async (tx) => {
    await tx.unsafe(schema);
    await tx`SELECT pg_advisory_xact_lock(7325104)`;
    for (const { name, email } of roster) {
      if (!name || !/^[^@\s]+@diracrobotics\.com$/i.test(email))
        throw new Error("Invalid member");
      await tx`INSERT INTO worktracker.members (id, name, email)
        SELECT COALESCE(max(id)+1,0), ${name}, ${email.toLowerCase()} FROM worktracker.members
        ON CONFLICT (email) DO NOTHING`;
    }
    await migratePersonalGoals(tx);
    const client = process.env.WORKTRACKER_GOOGLE_CLIENT_ID;
    if (client) {
      if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(client))
        throw new Error("Invalid client ID");
      await tx`INSERT INTO worktracker.config(key,value) VALUES ('google_client',${client})
        ON CONFLICT (key) DO UPDATE SET value = excluded.value`;
    }
  });
  const [row] =
    await sql`SELECT count(*)::int AS n FROM worktracker.members WHERE active`;
  console.log("Tracker schema ready. Active directory members:", row.n);
} finally {
  await sql.end();
}
