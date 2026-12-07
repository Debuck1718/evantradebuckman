import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { supportDatabase } from "../../../workspace/_support_db";
import { hasPlatformPermission } from "../../../workspace/_kernel_orgs";
import { requireAuthenticatedAccount, workspaceErrorResponse } from "../../../workspace/_store";

const replySchema = z.object({
  id: z.string().uuid(),
  requestId: z.string().uuid(),
  message: z.string().trim().min(1).max(20000),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  try {
    const accountId = await requireAuthenticatedAccount(request);
    if (!(await hasPlatformPermission(accountId, "admin:mail"))) {
      return NextResponse.json({ error: "Evantra Team admin access is required." }, { status: 403 });
    }

    const body: unknown = await request.json().catch(() => null);
    const input = replySchema.safeParse(body);
    if (!input.success) {
      return NextResponse.json({ error: "A valid email and reply are required." }, { status: 400 });
    }

    const result = await supportDatabase.query<{
      from_email: string;
      reply_to: string | null;
      subject: string | null;
      message_id: string | null;
    }>(
      `SELECT from_email, reply_to, subject, message_id
       FROM workspace.inbound_emails WHERE id = $1`,
      [input.data.id],
    );
    const email = result.rows[0];
    if (!email) {
      return NextResponse.json({ error: "Inbound email not found." }, { status: 404 });
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      console.error("[inbound reply] RESEND_API_KEY is not set");
      return NextResponse.json({ error: "Email sending is not configured." }, { status: 503 });
    }

    const subject = email.subject?.replace(/[\r\n]/g, " ").trim() || "(no subject)";
    const messageId = email.message_id;
    if (messageId && /[\r\n]/.test(messageId)) {
      console.error("[inbound reply] Invalid message ID");
      return NextResponse.json({ error: "This email has an invalid message ID." }, { status: 400 });
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `inbound-reply/${input.data.requestId}`,
      },
      body: JSON.stringify({
        from: process.env.INBOUND_REPLY_FROM?.trim() || "info@evantradebuckman.com",
        to: [email.reply_to || email.from_email],
        subject: /^re:/i.test(subject) ? subject : `Re: ${subject}`,
        text: input.data.message,
        ...(messageId ? { headers: { "In-Reply-To": messageId } } : {}),
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      console.error(`[inbound reply] Resend returned ${response.status}`);
      return NextResponse.json({ error: "Unable to send the reply. Try again." }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return workspaceErrorResponse(error, "Unable to send the reply.");
  }
}
