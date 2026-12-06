import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { localPreviewOnly, readRequests } from "@/lib/diracsim/waitlist";
import { ApprovalButton } from "@/components/diracsim/approval-button";
export const dynamic = "force-dynamic";
export default async function WaitlistPreview() {
  const host = (await headers()).get("host")?.split(":")[0];
  if (!localPreviewOnly() || !["localhost", "127.0.0.1"].includes(host ?? "")) notFound();
  const requests = await readRequests();
  return <main id="content" className="research-page"><span className="eyebrow orange">LOCAL PREVIEW / PRIVATE REVIEW</span><h1 style={{ fontSize: 46, letterSpacing: "-.05em", margin: "25px 0" }}>Early access requests.</h1><p className="muted">{requests.length} requests · {requests.filter(r => r.status === "approved").length} / 100 approved</p><div className="research-notice">This review page is available only on the local development server. Approving creates an email preview; nothing is sent.</div>{requests.length === 0 && <p className="muted">New requests will appear here after the early access form is submitted.</p>}{requests.map(entry => <article className="review-entry" key={entry.id}><div><span className="eyebrow orange">{entry.status.toUpperCase()}</span><h2>{entry.name}</h2><p>{entry.company} · {entry.email}</p></div>{entry.status === "pending" ? <ApprovalButton id={entry.id} /> : <details><summary>View invitation email</summary><strong>{entry.invitation?.subject}</strong><pre>{entry.invitation?.text}</pre><span className="eyebrow orange">PREVIEW ONLY / NOT SENT</span></details>}</article>)}</main>;
}
