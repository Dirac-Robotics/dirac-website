import { readFile } from "@/lib/worktracker/workspace";
export const dynamic = "force-dynamic";
export const GET = (
  _request: Request,
  context: { params: Promise<{ id: string }> },
) => readFile("personal", context);
