import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test, mock } from "node:test";
import { NextRequest } from "next/server.js";

process.env.DATABASE_URL = "postgres://test:test@localhost/test";
process.env.RESEND_WEBHOOK_SECRET = `whsec_${Buffer.from("test-secret").toString("base64")}`;
process.env.RESEND_API_KEY = "test-api-key";

const { getWorkspacePool } = await import("../app/api/workspace/_database.ts");
const { POST } = await import("../app/api/webhooks/resend/inbound/route.ts");

function request(event, valid = true, timestamp = String(Math.floor(Date.now() / 1000)), version = "v1") {
  const body = JSON.stringify(event);
  const id = "test-id";
  const signature = createHmac("sha256", "test-secret")
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");
  return new NextRequest("https://workspace.example.com/api/webhooks/resend/inbound", {
    method: "POST",
    headers: {
      "svix-id": id,
      "svix-timestamp": timestamp,
      "svix-signature": `${version},${valid ? signature : "invalid"}`,
    },
    body,
  });
}

const event = {
  type: "email.received",
  data: {
    email_id: "received-id",
    message_id: "<message@example.com>",
    from: "sender@example.com",
    to: ["info@example.com"],
    subject: "Hello",
    created_at: "2026-12-07T12:00:00Z",
  },
};

test("retrieves and stores received message content", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails/receiving/received-id?html_format=cid");
    assert.equal(options.headers.Authorization, "Bearer test-api-key");
    return Response.json({ text: "Hello there", html: "<p>Hello there</p>", reply_to: ["reply@example.com"] });
  });
  const queryMock = mock.method(getWorkspacePool(), "query", async () => ({}));
  try {
    const response = await POST(request(event));
    assert.equal(response.status, 200);
    assert.deepEqual(queryMock.mock.calls[0].arguments[1], [
      "<message@example.com>", "sender@example.com", null, "info@example.com",
      "Hello", "Hello there", "<p>Hello there</p>", "2026-12-07T12:00:00Z", "reply@example.com", "received-id",
    ]);
    assert.equal(fetchMock.mock.callCount(), 1);
  } finally {
    mock.restoreAll();
  }
});

test("rejects stale timestamps and unsupported signature versions", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => { throw new Error("unexpected fetch"); });
  try {
    const now = Math.floor(Date.now() / 1000);
    assert.equal((await POST(request(event, true, String(now - 301)))).status, 401);
    assert.equal((await POST(request(event, true, String(now + 301)))).status, 401);
    assert.equal((await POST(request(event, true, String(now), "v2"))).status, 401);
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally {
    mock.restoreAll();
  }
});

test("accepts timestamps at the five-minute boundary", async () => {
  mock.method(Date, "now", () => 1_800_000_000_000);
  mock.method(globalThis, "fetch", async () => Response.json({ text: "Hello", html: null }));
  mock.method(getWorkspacePool(), "query", async () => ({}));
  try {
    assert.equal((await POST(request(event, true, "1799999700"))).status, 200);
    assert.equal((await POST(request(event, true, "1800000300"))).status, 200);
  } finally {
    mock.restoreAll();
  }
});

test("stores duplicate deliveries with a single Resend email identity", async () => {
  mock.method(globalThis, "fetch", async () => Response.json({ text: "Hello", html: null }));
  const stored = new Set();
  const queryMock = mock.method(getWorkspacePool(), "query", async (sql, params) => {
    assert.match(sql, /ON CONFLICT \(resend_email_id\) DO NOTHING/);
    stored.add(params[9]);
    return {};
  });
  try {
    assert.equal((await POST(request(event))).status, 200);
    assert.equal((await POST(request(event))).status, 200);
    assert.equal(queryMock.mock.callCount(), 2);
    assert.deepEqual([...stored], ["received-id"]);
  } finally {
    mock.restoreAll();
  }
});

test("rejects invalid signatures without fetching or storing email", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => { throw new Error("unexpected fetch"); });
  const queryMock = mock.method(getWorkspacePool(), "query", async () => ({}));
  try {
    assert.equal((await POST(request(event, false))).status, 401);
    assert.equal(fetchMock.mock.callCount(), 0);
    assert.equal(queryMock.mock.callCount(), 0);
  } finally {
    mock.restoreAll();
  }
});

test("returns a failure for retrieval errors so delivery can be retried", async () => {
  mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  const queryMock = mock.method(getWorkspacePool(), "query", async () => ({}));
  try {
    assert.equal((await POST(request(event))).status, 500);
    assert.equal(queryMock.mock.callCount(), 0);
  } finally {
    mock.restoreAll();
  }
});
