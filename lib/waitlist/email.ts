import "server-only";
import { EmailClient } from "@azure/communication-email";
import { NotificationRejectedError, type NotificationSender } from "@/lib/waitlist/notifications";

const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function createEmailSender(client: Pick<EmailClient, "beginSend">, senderAddress: string, recipient: string): NotificationSender {
  return async (job, checkpoint) => {
  const signal = AbortSignal.timeout(45_000);
  const text = `New Sunflower 0.1 early access request\n\nName: ${job.name}\nEmail: ${job.email}\nCompany or lab: ${job.company}\nRequest ID: ${job.id}\n\nThe request has been saved in the website database. Review it and contact this person to arrange platform access. Replying to this email will reach the applicant. No platform access has been granted automatically.`;
  let poller: Awaited<ReturnType<EmailClient["beginSend"]>> | undefined;
  let terminalCode: string | undefined;
  try {
  poller = await client.beginSend({
    senderAddress,
    recipients: { to: [{ address: recipient }] },
    replyTo: [{ address: job.email, displayName: job.name }],
    disableUserEngagementTracking: true,
    content: {
      subject: "New Sunflower 0.1 early access request",
      plainText: text,
      html: `<div style="font-family:Arial,sans-serif;color:#202326;max-width:560px;margin:auto;padding:32px"><p style="font-size:12px;letter-spacing:2px">DIRAC ROBOTICS</p><h1 style="font-size:24px">Sunflower 0.1 early access</h1><p><strong>Name:</strong> ${escape(job.name)}<br><strong>Email:</strong> ${escape(job.email)}<br><strong>Company or lab:</strong> ${escape(job.company)}</p><p>This request is saved in the website database. Review it and contact the applicant to arrange access.</p><p>Reply to this email to reach the applicant.</p><p style="font-size:12px;color:#62676d">Request ${job.id}<br>No platform access has been granted automatically.</p></div>`,
    },
  }, {
    operationId: job.operationId,
    resumeFrom: job.resumeState ?? undefined,
    updateIntervalInMs: 1000,
    abortSignal: signal,
    onResponse: response => {
      const body = response.parsedBody;
      if (body && ["failed", "canceled"].includes(String(body.status).toLowerCase())) terminalCode = body.error?.code || "SendFailed";
    },
  });
  const acceptedState = poller.getOperationState();
  if (acceptedState.status === "failed" || acceptedState.status === "canceled") {
    throw new NotificationRejectedError(terminalCode || "SendFailed");
  }
  // Persist the accepted ACS operation before polling it. A restarted worker
  // resumes this operation instead of knowingly submitting another message.
  await checkpoint(poller.toString());
  const result = await poller.pollUntilDone({ abortSignal: signal });
  if (result.status !== "Succeeded") throw new NotificationRejectedError(result.error?.code || result.status || "SendFailed");
  } catch (error) {
    const state = poller?.getOperationState();
    if (terminalCode || state?.status === "failed" || state?.status === "canceled") {
      throw new NotificationRejectedError(terminalCode || "SendFailed");
    }
    throw error;
  }
  };
}
