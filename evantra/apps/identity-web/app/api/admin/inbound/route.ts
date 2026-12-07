import { NextRequest, NextResponse } from "next/server";

import { requireAuthenticatedAccount, workspaceErrorResponse } from "../../workspace/_store";
import { hasPlatformPermission } from "../../workspace/_kernel_orgs";
import {
  listInboundEmails,
  markInboundEmailRead,
} from "../../workspace/_support_orgs";


export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const accountId = await requireAuthenticatedAccount(request);

    if (!(await hasPlatformPermission(accountId, "admin:mail"))) {
      return NextResponse.json(
        { error: "Evantra Team admin access is required." },
        { status: 403 },
      );
    }

    const emails = await listInboundEmails();
    return NextResponse.json({ emails });
  } catch (error) {
    return workspaceErrorResponse(error, "Unable to load inbound emails.");
  }
}


export async function PATCH(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as { id?: unknown };

    if (typeof body.id !== "string" || body.id.length === 0) {
      return NextResponse.json({ error: "A valid email id is required." }, { status: 400 });
    }

    const accountId = await requireAuthenticatedAccount(request);

    if (!(await hasPlatformPermission(accountId, "admin:mail"))) {
      return NextResponse.json(
        { error: "Evantra Team admin access is required." },
        { status: 403 },
      );
    }

    await markInboundEmailRead(body.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return workspaceErrorResponse(error, "Unable to update the email.");
  }
}
