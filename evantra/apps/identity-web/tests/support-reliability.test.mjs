import assert from "node:assert/strict";
import { mock, test } from "node:test";

process.env.DATABASE_URL = "postgres://test:test@localhost/test";
const { getWorkspacePool } = await import("../app/api/workspace/_database.ts");
const { createSupportRequest, resolveSupportRequest } = await import("../app/api/workspace/_support_orgs.ts");

const input = { contactEmail: "user@example.com", category: "bug", subject: "A problem", message: "Something went wrong" };

function setup(failNotifications = false) {
  return mock.method(getWorkspacePool(), "query", async (sql) => {
    if (sql.includes("SELECT id FROM identity.accounts")) return { rows: [{ id: "account" }] };
    if (sql.includes("FROM workspace.workspaces AS w")) return { rows: [{ id: "workspace" }] };
    if (sql.includes("INSERT INTO workspace.members")) return { rows: [] };
    if (sql.includes("SELECT id FROM workspace.organizations")) return { rows: [{ id: "org" }] };
    if (sql.includes("WITH created AS") || sql.includes("WITH updated AS")) {
      assert.match(sql, /INSERT INTO workspace\.notifications/);
      if (failNotifications) throw new Error("notification insert failed");
      if (sql.includes("WITH updated AS")) return { rows: [{ account_id: "account" }] };
      return { rows: [{ id: "request", category: "bug", subject: input.subject, message: input.message, status: "OPEN", admin_reply: null, created_at: new Date("2026-01-01T00:00:00Z") }] };
    }
    throw new Error(`unexpected query: ${sql}`);
  });
}

test("support creation and notification use one atomic statement", async () => {
  const query = setup();
  try {
    assert.equal((await createSupportRequest("account", input)).id, "request");
    const statement = query.mock.calls.find((call) => call.arguments[0].includes("WITH created AS")).arguments[0];
    assert.match(statement, /m\.role IN \('OWNER', 'ADMIN'\)/);
  } finally { mock.restoreAll(); }
});

test("notification errors cause support creation and update to fail", async () => {
  setup(true);
  try {
    await assert.rejects(createSupportRequest("account", input), /notification insert failed/);
    await assert.rejects(resolveSupportRequest("admin", "request", "RESOLVED", "Done"), /notification insert failed/);
  } finally { mock.restoreAll(); }
});
