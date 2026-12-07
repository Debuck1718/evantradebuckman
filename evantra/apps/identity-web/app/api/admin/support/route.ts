import { NextRequest, NextResponse } from "next/server";

import { requireAuthenticatedAccount, workspaceErrorResponse } from "../../workspace/_store";
import { hasPlatformPermission } from "../../workspace/_kernel_orgs";
import {
  listAllSupportRequests,
  resolveSupportRequest,
} from "../../workspace/_support_orgs";
import { supportResolveSchema } from "../../workspace/_support_validation";


export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const accountId = await requireAuthenticatedAccount(request);

    if (!(await hasPlatformPermission(accountId, "admin:requests"))) {
      return NextResponse.json(
        { error: "Evantra Team admin access is required." },
        { status: 403 },
      );
    }

    const requests = await listAllSupportRequests();
    return NextResponse.json({ requests });
  } catch (error) {
    return workspaceErrorResponse(error, "Unable to load support requests.");
  }
}

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  try {
    const parsed = supportResolveSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update request." }, { status: 400 });
    }

    const accountId = await requireAuthenticatedAccount(request);

    if (!(await hasPlatformPermission(accountId, "admin:requests"))) {
      return NextResponse.json(
        { error: "Evantra Team admin access is required." },
        { status: 403 },
      );
    }

    await resolveSupportRequest(
      accountId,
      parsed.data.id,
      parsed.data.status,
      parsed.data.adminReply,
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    return workspaceErrorResponse(error, "Unable to update the request.");
  }
}
