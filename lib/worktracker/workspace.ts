import {
  api,
  body,
  member,
  sameOrigin,
  sql,
  TrackerError,
} from "@/lib/worktracker/service";
import { change, validLinks, type Workspace } from "@/lib/worktracker/model";
type Space = "team" | "personal";
const empty = { goals: [], projects: [], tasks: [], entries: [] };
function location(space: Space, actor: number) {
  const personal = space === "personal";
  return {
    workspace: personal
      ? sql`worktracker.personal_workspace`
      : sql`worktracker.workspace`,
    owner: personal ? sql`member_id=${actor}` : sql`singleton`,
    files: personal ? sql`worktracker.personal_files` : sql`worktracker.files`,
    fileOwner: personal ? sql`member_id=${actor}` : sql`true`,
  };
}
export const readWorkspace = (space: Space) =>
  api(async () => {
    const user = await member();
    const target = location(space, user);
    const result = await sql.begin(
      "isolation level repeatable read read only",
      async (tx) => {
        const directory =
          await tx`SELECT id,name FROM worktracker.members ORDER BY id`;
        const [row] =
          await tx`SELECT revision,content FROM ${target.workspace} WHERE ${target.owner}`;
        return {
          directory,
          user,
          space,
          revision: row?.revision ?? 0,
          db: row?.content ?? empty,
        };
      },
    );
    return Response.json(result);
  });
export const saveWorkspace = (request: Request, space: Space) =>
  api(async () => {
    sameOrigin(request);
    const actor = await member();
    const parsed = change.safeParse(await body(request, 12 * 1024 * 1024));
    if (!parsed.success)
      throw new TrackerError(400, parsed.error.issues[0].message);
    const { revision, db } = parsed.data;
    const target = location(space, actor);
    const personal = space === "personal";
    if (db.goals.some((g) => g.scope !== (personal ? "Personal" : "Team")))
      throw new TrackerError(400, "The goal belongs in a different workspace.");
    const result = await sql.begin(async (tx) => {
      if (personal)
        await tx`INSERT INTO worktracker.personal_workspace(member_id) VALUES(${actor}) ON CONFLICT DO NOTHING`;
      const [current] =
        await tx`SELECT revision,content FROM ${target.workspace} WHERE ${target.owner} FOR UPDATE`;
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
        if (personal) {
          await tx`INSERT INTO worktracker.personal_files(member_id,entry_id,name,bytes) VALUES (${actor},${note.id},${attachment.name},${bytes})
            ON CONFLICT(member_id,entry_id) DO UPDATE SET name=excluded.name, bytes=excluded.bytes`;
        } else {
          await tx`INSERT INTO worktracker.files(entry_id,name,bytes) VALUES (${note.id},${attachment.name},${bytes})
            ON CONFLICT(entry_id) DO UPDATE SET name=excluded.name, bytes=excluded.bytes`;
        }
        delete attachment.data;
      }
      const keep = new Set(db.entries.filter((k) => k.file).map((k) => k.id));
      const removed = [...prior]
        .filter(([id, file]) => file && !keep.has(id))
        .map(([id]) => id);
      if (removed.length)
        await tx`DELETE FROM ${target.files} WHERE ${target.fileOwner} AND entry_id IN ${tx(removed)}`;
      await tx`UPDATE ${target.workspace} SET content=${tx.json(db)},revision=revision+1,updated_by=${actor},updated_at=now() WHERE ${target.owner}`;
      return { revision: revision + 1, db };
    });
    return Response.json(result);
  });

export const readFile = (
  space: Space,
  { params }: { params: Promise<{ id: string }> },
) =>
  api(async () => {
    const target = location(space, await member());
    const { id } = await params;
    const [file] =
      await sql`SELECT name,bytes FROM ${target.files} WHERE ${target.fileOwner} AND entry_id=${id}`;
    if (!file) throw new TrackerError(404, "File unavailable.");
    return new Response(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition":
          "attachment; filename*=UTF-8''" +
          encodeURIComponent(file.name).replace(/'/g, "%27"),
      },
    });
  });
