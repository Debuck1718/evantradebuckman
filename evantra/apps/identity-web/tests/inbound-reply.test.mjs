import assert from "node:assert/strict";
import { test, mock } from "node:test";
import { NextRequest } from "next/server.js";

process.env.DATABASE_URL = "postgres://test:test@localhost/test";
process.env.RESEND_API_KEY = "test-api-key";
delete process.env.INBOUND_REPLY_FROM;

const { getWorkspacePool } = await import("../app/api/workspace/_database.ts");
const { POST } = await import("../app/api/admin/inbound/reply/route.ts");
const emailId = "b207bc01-fde1-4601-8a8b-2d47c884994f";
const requestId = "8d3e6e04-bfed-4648-8d16-79ed6b74e9c9";

function request(origin = "https://identity.example.com") {
  return new NextRequest("https://identity.example.com/api/admin/inbound/reply", {
    method: "POST",
    headers: { origin, cookie: "evantra_session_id=session" },
    body: JSON.stringify({ id: emailId, requestId, message: "Thanks!" }),
  });
}

function mockDatabase(role, emailOverrides = {}) {
  return mock.method(getWorkspacePool(), "query", async (sql) => {
    if (sql.includes("SELECT id FROM workspace.organizations")) return { rows: [{ id: "org" }] };
    if (sql.includes("FROM workspace.organizations WHERE id")) throw new Error("unexpected query");
    if (sql.includes("FROM workspace.organizations")) {
      return { rows: [{ id: "org", slug: "evantra-team", name: "Team", description: null, kind: "PLATFORM", created_at: new Date() }] };
    }
    if (sql.includes("FROM workspace.organization_members")) {
      return { rows: [{ id: "org:account", account_id: "account", organization_id: "org", role }] };
    }
    if (sql.includes("FROM workspace.inbound_emails")) {
      return { rows: [{ from_email: "sender@example.com", reply_to: "reply@example.com", subject: "Hello", message_id: "<test@example.com>", ...emailOverrides }] };
    }
    throw new Error(`unexpected query: ${sql}`);
  });
}

test("owner sends a threaded reply to Reply-To using an idempotency key", async () => {
  mockDatabase("OWNER");
  let outgoing;
  mock.method(globalThis, "fetch", async (url, options) => {
    if (String(url).endsWith("/identity/session")) return Response.json({ account: { id: "account" } });
    outgoing = { url, options, body: JSON.parse(options.body) };
    return Response.json({ id: "sent-id" });
  });
  try {
    assert.equal((await POST(request())).status, 200);
    assert.equal(outgoing.url, "https://api.resend.com/emails");
    assert.equal(outgoing.options.headers["Idempotency-Key"], `inbound-reply/${requestId}`);
    assert.equal(outgoing.body.from, "info@evantradebuckman.com");
    assert.deepEqual(outgoing.body.to, ["reply@example.com"]);
    assert.equal(outgoing.body.subject, "Re: Hello");
    assert.equal(outgoing.body.headers["In-Reply-To"], "<test@example.com>");
  } finally {
    mock.restoreAll();
  }
});

test("ordinary platform members cannot send replies", async () => {
  mockDatabase("MEMBER");
  let sent = false;
  mock.method(globalThis, "fetch", async (url) => {
    if (String(url).endsWith("/identity/session")) return Response.json({ account: { id: "account" } });
    sent = true;
    return Response.json({});
  });
  try {
    assert.equal((await POST(request())).status, 403);
    assert.equal(sent, false);
  } finally {
    mock.restoreAll();
  }
});

test("cross-origin requests cannot send replies", async () => {
  assert.equal((await POST(request("https://other.example.com"))).status, 403);
});

test("uses the sender for older messages and surfaces sending failures", async () => {
  mockDatabase("ADMIN", { reply_to: null });
  let recipient;
  mock.method(globalThis, "fetch", async (url, options) => {
    if (String(url).endsWith("/identity/session")) return Response.json({ account: { id: "account" } });
    recipient = JSON.parse(options.body).to;
    return new Response(null, { status: 503 });
  });
  try {
    assert.equal((await POST(request())).status, 502);
    assert.deepEqual(recipient, ["sender@example.com"]);
  } finally {
    mock.restoreAll();
  }
});
