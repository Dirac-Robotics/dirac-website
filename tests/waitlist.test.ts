import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { EmailClient } from "@azure/communication-email";
import * as schema from "../lib/db/schema";
import { createWaitlistStore, WaitlistRateLimitError } from "../lib/waitlist/store";
import { createWaitlistHandler } from "../lib/waitlist/http";
import { createNotificationProcessor, NotificationRejectedError } from "../lib/waitlist/notifications";
import { createEmailSender } from "../lib/waitlist/email";
import { waitlistSchema } from "../lib/waitlist/validation";

let directory: string;
let engine: PGlite | undefined;
let socket: PGLiteSocketServer | undefined;
let client: ReturnType<typeof postgres>;
let store: ReturnType<typeof createWaitlistStore>;
const person = { name: "Launch Tester", email: "launch@example.test", company: "Synthetic Robotics" };
const migration = new URL("../lib/db/migrations/0005_same_psynapse.sql", import.meta.url);

async function connect() {
  const testUrl = process.env.TEST_DATABASE_URL;
  if (testUrl) {
    const target = new URL(testUrl);
    if (!['localhost', '127.0.0.1'].includes(target.hostname) || target.pathname !== "/dirac_test") throw new Error("Tests require an isolated local dirac_test database");
    client = postgres(testUrl, { max: 6, prepare: false });
  } else {
    engine = await PGlite.create(path.join(directory, "postgres"));
    socket = new PGLiteSocketServer({ db: engine, path: path.join(directory, "db.sock") });
    await socket.start();
    client = postgres({ path: path.join(directory, "db.sock"), database: "postgres", username: "postgres", max: 1, prepare: false });
  }
  store = createWaitlistStore(drizzle(client, { schema }));
}
before(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "dirac-waitlist-"));
  await connect();
  await client.unsafe(await readFile(migration, "utf8"));
});
beforeEach(async () => { await client`TRUNCATE waitlist_signups, waitlist_rate_limits`; });
after(async () => {
  await client?.end();
  await socket?.stop();
  await engine?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});
const handler = (afterSave: (id: string) => void = () => {}) => createWaitlistHandler({ store, afterSave, siteUrl: "https://diracrobotics.com", hashSecret: "test-key" });
const request = (body: unknown = person, headers: Record<string,string> = {}) => new Request("https://diracrobotics.com/api/waitlist", { method: "POST", headers: { "Content-Type": "application/json", origin: "https://diracrobotics.com", "x-forwarded-for": "192.0.2.1", ...headers }, body: JSON.stringify(body) });
const row = async () => (await client`SELECT * FROM waitlist_signups`)[0];
const due = async () => { await client`UPDATE waitlist_signups SET notification_after = now() - interval '1 second', notification_lease_until = now() - interval '1 second'`; };

test("validation trims and normalizes; rejects malformed and injected fields", () => {
  assert.deepEqual(waitlistSchema.parse({ ...person, email: " Launch@Example.Test ", name: " Launch Tester " }), person);
  for (const input of [{...person,name:"a\nb"}, {...person,email:"not-an-email"}, {...person,company:""}, {...person,website:"spam"}, {...person,admin:true}]) assert.equal(waitlistSchema.safeParse(input).success, false);
});

test("HTTP success only happens after a persisted row and pending notification exist", async () => {
  let savedId = "";
  const response = await handler(id => { savedId = id; })(request());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  const saved = await row();
  assert.equal(saved.id, savedId);
  assert.equal(saved.email, person.email);
  assert.equal(saved.status, "pending");
  assert.equal(saved.notification_sent_at, null);
  assert.ok(saved.notification_operation_id);
});

test("concurrent duplicates create one signup and keep the original details", async () => {
  const original = await store.register(person, []);
  const ids = await Promise.all(Array.from({length:12}, () => store.register({ ...person, name: "Changed Name" }, [])));
  assert.ok(ids.every(item => item.id === original.id));
  assert.equal((await client`SELECT id FROM waitlist_signups`).length, 1);
  assert.equal((await row()).name, person.name);
  assert.equal((await handler()(request({...person,email:"LAUNCH@EXAMPLE.TEST"}))).status, 200);
});

test("concurrent notification attempts send once", async () => {
  const saved = await store.register(person, []);
  let sent = 0;
  const processor = createNotificationProcessor(store, async () => { sent++; });
  const outcomes = await Promise.all(Array.from({length:8}, () => processor.processOne(saved.id)));
  assert.equal(sent, 1);
  assert.equal(outcomes.filter(value => value === "sent").length, 1);
  assert.ok((await row()).notification_sent_at);
  await store.register(person, []);
  assert.equal(await processor.processOne(saved.id), "empty");
});

test("email failure preserves signup and resume state, then recovers", async () => {
  await store.register(person, []);
  const failed = createNotificationProcessor(store, async (_, checkpoint) => { await checkpoint("provider-pending-state"); throw new Error("network unavailable"); });
  assert.equal(await failed.processOne(), "retry");
  const pending = await row();
  assert.equal(pending.notification_sent_at, null);
  assert.equal(pending.notification_resume_state, "provider-pending-state");
  assert.equal(pending.notification_attempts, 1);
  assert.ok(new Date(pending.notification_after).getTime() > Date.now());
  assert.equal(await failed.processOne(), "empty");
  await due();
  const restarted = createNotificationProcessor(store, async job => { assert.equal(job.resumeState, "provider-pending-state"); });
  assert.equal(await restarted.processOne(), "sent");
  assert.equal((await row()).notification_attempts, 2);
});

test("terminal provider failure resets the failed operation for the next attempt", async () => {
  await store.register(person, []);
  const operation = (await row()).notification_operation_id;
  const processor = createNotificationProcessor(store, async (_, checkpoint) => { await checkpoint("failed-state"); throw new NotificationRejectedError("EmailRejected"); });
  await processor.processOne();
  const saved = await row();
  assert.notEqual(saved.notification_operation_id, operation);
  assert.equal(saved.notification_resume_state, null);
  assert.equal(saved.notification_last_error, "EmailRejected");
});

test("expired work is reclaimed and old workers cannot change the new lease", async () => {
  await store.register(person, []);
  const first = (await store.claim())!;
  assert.equal(await store.claim(), undefined);
  await due();
  const second = (await store.claim())!;
  assert.notEqual(second.lease, first.lease);
  await assert.rejects(store.checkpoint(first, "stale"));
  await store.sent(first);
  await store.retry(first, "Stale", true);
  assert.equal((await row()).notification_lease, second.lease);
  assert.equal((await row()).notification_sent_at, null);
  await store.sent(second);
  assert.ok((await row()).notification_sent_at);
});

test("rate limits are atomic, roll back other buckets, and reset after expiry", async () => {
  const buckets = [{key:"a",limit:10,windowSeconds:3600},{key:"b",limit:1,windowSeconds:3600}];
  await store.register(person, buckets);
  await assert.rejects(store.register(person, buckets), WaitlistRateLimitError);
  assert.equal((await client`SELECT hits FROM waitlist_rate_limits WHERE bucket='a'`)[0].hits, 1);
  await client`UPDATE waitlist_rate_limits SET resets_at = now() - interval '1 second'`;
  await store.register(person, buckets);
  assert.equal((await client`SELECT hits FROM waitlist_rate_limits WHERE bucket='b'`)[0].hits, 1);
  const attempts = await Promise.allSettled(Array.from({length:10}, (_,i) => store.register({...person,email:`parallel${i}@example.test`}, [{key:"parallel",limit:3,windowSeconds:3600}])));
  assert.equal(attempts.filter(item => item.status === "fulfilled").length, 3);
});

test("HTTP rejects spam, cross-site requests, oversized and malformed data", async () => {
  const cases = [
    [request(person,{origin:"https://unrelated.test"}),403],
    [request(person,{"sec-fetch-site":"cross-site"}),403],
    [request(person,{"Content-Type":"text/plain"}),415],
    [request({...person,website:"spam"}),400],
    [request({...person,name:"x".repeat(5000)}),413],
    [new Request("https://diracrobotics.com/api/waitlist", {method:"POST", headers:{"Content-Type":"application/json"},body:"{"}),400],
  ] as const;
  for (const [input,status] of cases) assert.equal((await handler()(input)).status,status);
  assert.equal((await client`SELECT id FROM waitlist_signups`).length,0);
  for(let i=0;i<3;i++) assert.equal((await handler()(request())).status,200);
  const limited=await handler()(request());
  assert.equal(limited.status,429);
  assert.ok(Number(limited.headers.get("Retry-After"))>0);
});

test("a database outage cannot report success; a scheduler outage cannot undo a saved signup", async () => {
  let called=false;
  const failed=createWaitlistHandler({store:{register:async()=>{throw new Error("offline");}},siteUrl:"https://diracrobotics.com",hashSecret:"test",afterSave:()=>{called=true;}});
  assert.equal((await failed(request())).status,503);
  assert.equal(called,false);
  assert.equal((await handler(()=>{throw new Error("scheduler unavailable");})(request())).status,200);
  assert.equal((await row()).email,person.email);
});

test("saved signup and unfinished notification survive closing and reopening the database", async () => {
  await store.register(person, []);
  const job = (await store.claim())!;
  await store.checkpoint(job,"restart-state");
  await client.end();
  await socket?.stop();
  await engine?.close();
  await connect();
  assert.equal((await row()).email,person.email);
  await due();
  assert.equal((await store.claim())?.resumeState,"restart-state");
});

test("ACS adapter recognizes rejected pollers rather than retrying a dead operation forever", async () => {
  await store.register(person,[]);
  const job=(await store.claim())!;
  const terminalPoller = {
    toString:()=>"provider-state",
    pollUntilDone:async()=>{throw new Error("provider operation failed");},
    getOperationState:()=>({status:"failed"}),
  };
  const adapter=createEmailSender({beginSend:async()=>terminalPoller} as unknown as Pick<EmailClient,"beginSend">,"sender@example.test","founders@example.test");
  await assert.rejects(adapter(job, state=>store.checkpoint(job,state)),NotificationRejectedError);
});

test("ACS notification escapes user markup, uses founders recipient, and resumes the saved operation", async () => {
  await store.register({...person,name:"<script>tester</script>",company:"Lab & Co"},[]);
  const job=(await store.claim())!;
  job.resumeState="saved-provider-operation";
  let checkpointed=false;
  const fake = { beginSend: async (message: Parameters<EmailClient["beginSend"]>[0], options: Parameters<EmailClient["beginSend"]>[1]) => {
    assert.deepEqual(message.recipients.to,[{address:"founders@diracrobotics.com"}]);
    assert.equal(message.replyTo?.[0].address,person.email);
    assert.ok(message.content.html?.includes("&lt;script&gt;tester&lt;/script&gt;"));
    assert.ok(message.content.html?.includes("Lab &amp; Co"));
    assert.equal(options?.operationId,job.operationId);
    assert.equal(options?.resumeFrom,job.resumeState);
    return {
      toString:()=>"resumable-state",
      getOperationState:()=>({status:"running"}),
      pollUntilDone:async()=>{assert.equal(checkpointed,true);return {status:"Succeeded"};},
    };
  }};
  await createEmailSender(fake as unknown as Pick<EmailClient,"beginSend">,"sender@example.test","founders@diracrobotics.com")(job,async()=>{checkpointed=true;});
});
