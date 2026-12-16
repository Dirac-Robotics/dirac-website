import { api, member, sql, TrackerError } from "@/lib/worktracker/service";
export const dynamic = "force-dynamic";
export const GET = (
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) =>
  api(async () => {
    await member();
    const { id } = await params;
    const [file] =
      await sql`SELECT name,bytes FROM worktracker.files WHERE entry_id=${id}`;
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
