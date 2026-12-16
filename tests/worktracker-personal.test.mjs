import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import postgres from "postgres";
import { migratePersonalGoals } from "../scripts/worktracker-personal-migration.mjs";

test("legacy personal trees and files move together, and ambiguous ownership stays private", async () => {
  const dir = await mkdtemp(join(tmpdir(), "tracker-privacy-"));
  const engine = await PGlite.create(),
    path = join(dir, "db.sock");
  const socket = new PGLiteSocketServer({ db: engine, path });
  await socket.start();
  const db = postgres({
    path,
    database: "postgres",
    username: "postgres",
    prepare: false,
    max: 1,
  });
  try {
    await db.unsafe(
      await readFile(
        new URL("../lib/worktracker/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    await db`INSERT INTO worktracker.members(id,email,name) VALUES(0,'one@example.test','One'),(1,'two@example.test','Two')`;
    const goals = [
      { id: "team", scope: "Team", owners: [0, 1] },
      { id: "one", scope: "Personal", owners: [0] },
      { id: "two", scope: "Personal", owners: [1] },
      { id: "unresolved", scope: "Personal", owners: [0, 1] },
    ];
    const doc = {
      goals,
      projects: goals.map((g) => ({ id: "p-" + g.id, parent: g.id })),
      tasks: goals.map((g) => ({ id: "t-" + g.id, parent: "p-" + g.id })),
      entries: goals.map((g) => ({
        id: "e-" + g.id,
        project: "p-" + g.id,
        task: "t-" + g.id,
        file: { name: "paper.txt" },
      })),
    };
    await db`UPDATE worktracker.workspace SET content=${db.json(doc)}`;
    for (const e of doc.entries)
      await db`INSERT INTO worktracker.files VALUES(${e.id},'paper.txt',${Buffer.from(e.id)})`;
    await db.begin(migratePersonalGoals);
    await db.begin(migratePersonalGoals);
    const [{ content, revision }] =
      await db`SELECT * FROM worktracker.workspace`;
    assert.equal(revision, 1);
    for (const k of Object.keys(doc)) assert.deepEqual(content[k], [doc[k][0]]);
    const privateRows =
      await db`SELECT member_id,content FROM worktracker.personal_workspace ORDER BY member_id`;
    for (const [i, row] of privateRows.entries()) {
      assert.equal(row.member_id, i);
      for (const k of Object.keys(doc))
        assert.deepEqual(row.content[k], [doc[k][i + 1]]);
    }
    assert.equal(privateRows.length, 2);
    const privateFiles =
      await db`SELECT member_id,bytes FROM worktracker.personal_files ORDER BY member_id`;
    assert.deepEqual(
      privateFiles.map((f) => [f.member_id, f.bytes.toString()]),
      [
        [0, "e-one"],
        [1, "e-two"],
      ],
    );
    const sharedFiles = await db`SELECT entry_id FROM worktracker.files`;
    assert.deepEqual(
      sharedFiles.map((f) => f.entry_id),
      ["e-team"],
    );
    const [unresolved] =
      await db`SELECT content,files FROM worktracker.unassigned_personal`;
    assert.deepEqual(unresolved.content.goals, [goals[3]]);
    assert.equal(
      Buffer.from(unresolved.files[0].base64, "base64").toString(),
      "e-unresolved",
    );
    await assert.rejects(
      db`UPDATE worktracker.workspace SET content=${db.json(doc)}`,
      { code: "23514" },
    );
  } finally {
    await db.end();
    await socket.stop();
    await engine.close();
    await rm(dir, { recursive: true, force: true });
  }
});
