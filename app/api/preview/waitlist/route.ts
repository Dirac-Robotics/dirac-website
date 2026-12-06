import { allowedLocalRequest, approveRequest } from "@/lib/diracsim/waitlist";
export async function POST(request: Request) {
  if (!allowedLocalRequest(request)) return Response.json({ error: "Local preview only" }, { status: 403 });
  try { const body = await request.json(); if (typeof body.id !== "string") return Response.json({ error: "Invalid request" }, { status: 400 }); await approveRequest(body.id); return Response.json({ ok: true }); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Could not approve request" }, { status: 400 }); }
}
