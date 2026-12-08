import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { NextRequest } from "next/server.js";

process.env.DATABASE_URL = "postgres://test:test@localhost/test";
const { getWorkspacePool } = await import("../app/api/workspace/_database.ts");
const inbound = await import("../app/api/admin/inbound/route.ts");
const support = await import("../app/api/admin/support/route.ts");
const adminAccess = await import("../app/api/workspace/admin-access/route.ts");
const id = "b207bc01-fde1-4601-8a8b-2d47c884994f";

function request(path, method = "GET", body) {
  return new NextRequest(`https://identity.example.com${path}`, {
    method,
    headers: { cookie: "evantra_session_id=session" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function setup(role) {
  mock.method(globalThis, "fetch", async () => Response.json({ account: { id: "account" } }));
  return mock.method(getWorkspacePool(), "query", async (sql) => {
    if (sql.includes("SELECT id FROM workspace.organizations")) return { rows: [{ id: "org" }] };
    if (sql.includes("FROM workspace.organizations")) return { rows: [{ id: "org", slug: "evantra-team", name: "Team", description: null, kind: "PLATFORM", created_at: new Date() }] };
    if (sql.includes("FROM workspace.organization_members")) return { rows: [{ id: "org:account", account_id: "account", organization_id: "org", role }] };
    if (sql.includes("workspace.inbound_emails") || sql.includes("workspace.support_requests")) return { rows: [] };
    throw new Error(`unexpected query: ${sql}`);
  });
}

for (const role of ["OWNER", "ADMIN", "MEMBER"]) {
  test(`${role} access to inbox and support is role-bound`, async () => {
    const query = setup(role);
    try {
      const expected = role === "MEMBER" ? 403 : 200;
      assert.equal((await inbound.GET(request("/api/admin/inbound"))).status, expected);
      assert.equal((await inbound.PATCH(request("/api/admin/inbound", "PATCH", { id }))).status, expected);
      assert.equal((await support.GET(request("/api/admin/support"))).status, expected);
      const access = await adminAccess.GET(request("/api/workspace/admin-access"));
      assert.equal(access.status, 200);
      assert.equal((await access.json()).allowed, role !== "MEMBER");
      if (role === "MEMBER") {
        assert.equal((await support.PATCH(request("/api/admin/support", "PATCH", { id, status: "IN_REVIEW" }))).status, 403);
        assert.equal(query.mock.calls.some((call) => /workspace\.inbound_emails|workspace\.support_requests/.test(call.arguments[0])), false);
      }
    } finally {
      mock.restoreAll();
    }
  });
}
