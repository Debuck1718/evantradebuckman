import { NextRequest, NextResponse } from "next/server";

import { hasPlatformPermission } from "../_kernel_orgs";
import { requireAuthenticatedAccount, workspaceErrorResponse } from "../_store";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const accountId = await requireAuthenticatedAccount(request);
    const [mail, requests, clients] = await Promise.all([
      hasPlatformPermission(accountId, "admin:mail"),
      hasPlatformPermission(accountId, "admin:requests"),
      hasPlatformPermission(accountId, "admin:clients"),
    ]);

    return NextResponse.json(
      { allowed: mail || requests || clients },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return workspaceErrorResponse(error, "Unable to check admin access.");
  }
}
