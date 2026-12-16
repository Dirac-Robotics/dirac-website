import {
  api,
  body,
  member,
  sameOrigin,
  sql,
  TrackerError,
} from "@/lib/worktracker/service";
import { change, validLinks, type Workspace } from "@/lib/worktracker/model";
export const dynamic = "force-dynamic";
export const GET = () =>
  api(async () => {
    const user = await member();
    const result = await sql.begin(
      "isolation level repeatable read read only",
      async (tx) => {
        const directory =
          await tx`SELECT id,name FROM worktracker.members ORDER BY id`;
        const [row] =
          await tx`SELECT revision,content FROM worktracker.workspace WHERE singleton`;
        return { directory, user, revision: row.revision, db: row.content };
      },
    );
    return Response.json(result);
  });
export const PUT = (request: Request) =>
  api(async () => {
    sameOrigin(request);
    const actor = await member();
    const parsed = change.safeParse(await body(request, 12 * 1024 * 1024));
    if (!parsed.success)
      throw new TrackerError(400, parsed.error.issues[0].message);
    const { revision, db } = parsed.data;
    const result = await sql.begin(async (tx) => {
      const [current] =
        await tx`SELECT revision,content FROM worktracker.workspace WHERE singleton FOR UPDATE`;
      if (current.revision !== revision)
        throw new TrackerError(
          409,
          "Someone updated the workspace. Reload to review their changes.",
        );
      const directory = await tx`SELECT id FROM worktracker.members`;
      if (!validLinks(db, new Set(directory.map((r) => Number(r.id)))))
        throw new TrackerError(
          400,
          "One or more linked items are unavailable.",
        );
      const prior = new Map(
        (current.content as Workspace).entries.map((k) => [k.id, k.file]),
      );
      for (const note of db.entries) {
        const attachment = note.file;
        if (!attachment) continue;
        if (attachment.data === undefined) {
          if (prior.get(note.id)?.name !== attachment.name)
            throw new TrackerError(400, "Attach the file before saving.");
          continue;
        }
        const match = /^data:[^,]{0,120};base64,([A-Za-z0-9+/]*={0,2})$/.exec(
          attachment.data,
        );
        if (!match) throw new TrackerError(400, "Invalid attachment.");
        const bytes = Buffer.from(match[1], "base64");
        if (bytes.length > 2 * 1024 * 1024)
          throw new TrackerError(413, "Files must be 2 MB or smaller.");
        await tx`INSERT INTO worktracker.files(entry_id,name,bytes) VALUES (${note.id},${attachment.name},${bytes})
        ON CONFLICT(entry_id) DO UPDATE SET name=excluded.name, bytes=excluded.bytes`;
        delete attachment.data;
      }
      const keep = new Set(db.entries.filter((k) => k.file).map((k) => k.id));
      const removed = [...prior]
        .filter(([id, file]) => file && !keep.has(id))
        .map(([id]) => id);
      if (removed.length)
        await tx`DELETE FROM worktracker.files WHERE entry_id IN ${tx(removed)}`;
      await tx`UPDATE worktracker.workspace SET content=${tx.json(db)},revision=revision+1,updated_by=${actor},updated_at=now() WHERE singleton`;
      return { revision: revision + 1, db };
    });
    return Response.json(result);
  });
