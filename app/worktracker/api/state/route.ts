import { readWorkspace, saveWorkspace } from "@/lib/worktracker/workspace";
export const dynamic = "force-dynamic";
export const GET = () => readWorkspace("team");
export const PUT = (request: Request) => saveWorkspace(request, "team");
