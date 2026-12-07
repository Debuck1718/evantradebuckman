import { createHmac, timingSafeEqual } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  supportDatabase,
} from "../../../workspace/_support_db";

const receivedEmailSchema = z.object({
  text: z.string().nullable(),
  html: z.string().nullable(),
  reply_to: z.array(z.string()).nullable().optional(),
});

function verifySvixSignature(
  id: string,
  timestamp: string,
  payload: string,
  signatureHeader: string,
): boolean {
  const secret = process.env.RESEND_WEBHOOK_SECRET;

  if (!secret) {
    console.error("RESEND_WEBHOOK_SECRET is not set");

    return false;
  }

  const parts = signatureHeader.split(" ").filter(Boolean);

  const secretKey = secret.replace(/^whsec_/, "");
  const timestampSeconds = Number(timestamp);
  if (!/^\d+$/.test(timestamp) || !Number.isSafeInteger(timestampSeconds) ||
      Math.abs(Math.floor(Date.now() / 1000) - timestampSeconds) > 300) {
    return false;
  }

  const expectedSignature = createHmac("sha256", Buffer.from(secretKey, "base64"))
    .update(`${id}.${timestamp}.${payload}`)
    .digest("base64");

  return parts.some((part) => {
    const [version, given] = part.split(",");

    if (version !== "v1" || !given) return false;

    const givenBuffer = Buffer.from(given);
    const expectedBuffer = Buffer.from(expectedSignature);
    return givenBuffer.length === expectedBuffer.length &&
      timingSafeEqual(givenBuffer, expectedBuffer);
  });
}

/**
 * Resend "email.received" webhook.
 * Persists the inbound email so it
 * can be displayed on the admin
 * dashboard inbox.
 */
export async function POST(
  request: NextRequest,
) {
  try {
    const rawBody = await request.text();

    const id = request.headers.get("svix-id") ?? "";
    const timestamp = request.headers.get("svix-timestamp") ?? "";
    const signature = request.headers.get("svix-signature") ?? "";

    if (
      !id ||
      !timestamp ||
      !signature ||
      !verifySvixSignature(id, timestamp, rawBody, signature)
    ) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 },
      );
    }

    const event = JSON.parse(rawBody) as {
      type?: string;
      data?: {
        email_id?: string;
        message_id?: string;
        from?: string;
        to?: string | string[];
        subject?: string;
        created_at?: string;
      };
    };

    if (event.type !== "email.received") {
      return NextResponse.json({ received: true });
    }

    if (!event.data || !event.data.email_id || typeof event.data.email_id !== "string") {
      throw new Error("Received email webhook is missing email_id.");
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("RESEND_API_KEY is not set for received email retrieval.");
    }

    const emailResponse = await fetch(
      `https://api.resend.com/emails/receiving/${encodeURIComponent(event.data.email_id)}?html_format=cid`,
      { headers: { Authorization: `Bearer ${apiKey}` }, cache: "no-store" },
    );
    if (!emailResponse.ok) {
      throw new Error(`Received email retrieval failed with status ${emailResponse.status}.`);
    }

    const email = receivedEmailSchema.parse(await emailResponse.json());

    const fromMatch =
      /^"?([^"]*)"?\s*<([^>]+)>$/.exec(event.data.from ?? "") ?? null;

    const fromEmail = fromMatch
      ? fromMatch[2]
      : event.data.from ?? "unknown";
    const fromName = fromMatch ? fromMatch[1] || null : null;

    const toRaw = Array.isArray(event.data.to)
      ? event.data.to[0]
      : event.data.to;

    const toEmail = toRaw ?? "unknown";

    await supportDatabase.query(
      `INSERT INTO workspace.inbound_emails
         (message_id, from_email, from_name, to_email, subject, body_text, body_html, received_at, reply_to, resend_email_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, NOW()), $9, $10)
       ON CONFLICT (resend_email_id) DO NOTHING`,
      [
        event.data.message_id ?? null,
        fromEmail,
        fromName,
        toEmail,
        event.data.subject ?? null,
        email.text,
        email.html,
        event.data.created_at ?? null,
        email.reply_to?.[0] ?? null,
        event.data.email_id,
      ],
    );

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Inbound webhook error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 },
    );
  }
}
