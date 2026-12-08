import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server.js";

process.env.NEXT_PUBLIC_WORKSPACE_HOST = "workspace.example.com";
process.env.NEXT_PUBLIC_IDENTITY_HOST = "identity.example.com";

const { proxy } = await import("../proxy.ts");
const surface = process.env.EVANTRA_APP_SURFACE || "all";

function request(host, path) {
  return new NextRequest(`https://${host}${path}`, {
    headers: { host },
    method: "POST",
  });
}

test(`inbound webhook belongs to the workspace surface (${surface})`, () => {
  const workspace = proxy(request("workspace.example.com", "/api/webhooks/resend/inbound"));
  if (surface === "identity") {
    assert.equal(workspace.status, 307);
    assert.equal(workspace.headers.get("location"), "https://workspace.example.com/");
  } else {
    assert.equal(workspace.headers.get("x-middleware-next"), "1");
  }

  if (surface !== "workspace") {
    const identity = proxy(request("identity.example.com", "/api/webhooks/resend/inbound"));
    assert.equal(identity.status, 307);
    assert.equal(identity.headers.get("location"), "https://workspace.example.com/api/webhooks/resend/inbound");
  }
});

test("other webhook paths remain outside the workspace surface", () => {
  const response = proxy(request("workspace.example.com", "/api/webhooks/other"));
  if (surface === "all" || surface === "workspace") {
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("location"), "https://identity.example.com/api/webhooks/other");
  } else {
    assert.equal(response.headers.get("x-middleware-next"), "1");
  }
});

test("admin routes use workspace and identity backend remains same-origin", () => {
  for (const path of ["/admin", "/admin/inbound", "/api/admin/inbound"]) {
    const workspace = proxy(request("workspace.example.com", path));
    if (surface === "identity") {
      assert.equal(workspace.status, 307);
    } else {
      assert.equal(workspace.headers.get("x-middleware-next"), "1");
    }

    if (surface !== "workspace") {
      const identity = proxy(request("identity.example.com", path));
      assert.equal(identity.status, 307);
      assert.equal(identity.headers.get("location"), `https://workspace.example.com${path}`);
    }
  }

  for (const host of ["identity.example.com", "workspace.example.com"]) {
    const response = proxy(request(host, "/api/backend/identity/session"));
    assert.equal(response.headers.get("x-middleware-next"), "1");
  }
  if (surface === "all" || surface === "workspace") {
    const response = proxy(request("workspace.example.com", "/api/backend/identity/authenticate"));
    assert.equal(response.headers.get("location"), "https://identity.example.com/api/backend/identity/authenticate");
  }
});
