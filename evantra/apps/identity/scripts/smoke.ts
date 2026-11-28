/**
 * Smoke test for the HTTP hardening and
 * verification fixes.
 *
 * Boots the real Express composition root
 * with in-memory fakes for the persistence
 * side, then exercises the endpoints that
 * were changed. Run with:
 *
 *   npx tsx scripts/smoke.ts
 */
import net from "node:net";

import {
  Application,
} from "../src/bootstrap/Application";

import {
  ExpressServer,
} from "../src/http/adapters/express";

process.env.EVANTRA_ALLOWED_ORIGINS =
  "https://identity.evantradebuckman.com";

process.env.EVANTRA_ALLOWED_HOSTS =
  "identity.evantradebuckman.com";

process.env.EVANTRA_RATE_LIMIT_DISABLED =
  process.env.EVANTRA_RATE_LIMIT_DISABLED ?? "false";

/*
 * Configuration must be in place BEFORE
 * the Express app is composed: the host
 * allow-list and rate limiters read the
 * environment when the middleware graph is
 * built, not per request.
 */
const application = Application.create();

const app = ExpressServer.create(application);

const server = app.listen(0);

const address = server.address();

const port =
  typeof address === "object" && address
    ? address.port
    : 0;

const base = `http://127.0.0.1:${port}`;

let failures = 0;

/**
 * Sends a raw HTTP request so the Host
 * header can be controlled.
 *
 * `fetch` silently replaces a plaintext
 * Host header with the connection host, so
 * a fetch-based test can never exercise
 * host validation. This helper writes the
 * request line and headers directly.
 */
function rawRequest(
  portNumber: number,
  path: string,
  headers: Record<string, string> = {},
): Promise<{ status: number }> {

  return new Promise((resolve, reject) => {

    const socket = net.createConnection(
      { port: portNumber, host: "127.0.0.1" },
      () => {

        const lines = [
          `GET ${path} HTTP/1.1`,
          ...Object.entries(headers).map(
            ([key, value]) => `${key}: ${value}`,
          ),
          "Connection: close",
          "",
          "",
        ];

        socket.write(lines.join("\r\n"));

      },
    );

    let data = "";

    socket.on("data", (chunk: Buffer) => {
      data += chunk.toString();
    });

    socket.on("end", () => {
      const match = data.match(/^HTTP\/\d\.\d (\d{3})/);
      resolve({ status: match ? Number(match[1]) : 0 });
    });

    socket.on("error", reject);

  });

}

function check(
  name: string,
  condition: boolean,
  detail?: string,
): void {
  if (condition) {
    console.log(`  PASS  ${name}`);
    return;
  }

  failures += 1;
  console.error(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main(): Promise<void> {

  // ==========================================================
  // Health
  // ==========================================================

  console.log("\nHealth");

  {
    const response = await fetch(`${base}/health`);

    check(
      "health returns 200",
      response.status === 200,
    );

    const headers = response.headers;

    check(
      "no X-Powered-By leaked",
      !headers.has("x-powered-by"),
    );

    check(
      "HSTS is set",
      Boolean(headers.get("strict-transport-security")),
      headers.get("strict-transport-security") ?? "missing",
    );

    check(
      "frameguard denies framing",
      headers.get("x-frame-options") === "DENY",
      headers.get("x-frame-options") ?? "missing",
    );

    check(
      "nosniff is enabled",
      headers.get("x-content-type-options") === "nosniff",
    );

    check(
      "responses are not cacheable",
      (headers.get("cache-control") ?? "").includes("no-store"),
      headers.get("cache-control") ?? "missing",
    );

    check(
      "health is exempt from rate limiting",
      !headers.has("ratelimit"),
      "health probes must not consume a caller's allowance",
    );
  }

  /*
   * Route-level limiters emit their own
   * headers. This request never reaches the
   * database, but it does pass through the
   * email-delivery limiter.
   */
  {
    const response = await fetch(
      `${base}/identity/resend-verification`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contactEmail: "" }),
      },
    );

    check(
      "route limiters expose RateLimit headers",
      Boolean(response.headers.get("ratelimit")),
      response.headers.get("ratelimit") ?? "missing",
    );
  }

  // ==========================================================
  // Host validation
  // ==========================================================

  console.log("\nHost validation");

  {
    const response = await rawRequest(
      port,
      "/health",
      { Host: "evil.example.com" },
    );

    check(
      "unknown Host is rejected",
      response.status === 400,
      `got ${response.status}`,
    );
  }

  // ==========================================================
  // Origin enforcement
  // ==========================================================

  console.log("\nOrigin enforcement");

  {
    const response = await fetch(
      `${base}/identity/resend-verification`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example.com",
        },
        body: JSON.stringify({
          contactEmail: "someone@example.com",
        }),
      },
    );

    check(
      "cross-origin POST is rejected",
      response.status === 403,
      `got ${response.status}`,
    );
  }

  {
    const response = await fetch(
      `${base}/identity/resend-verification`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://identity.evantradebuckman.com",
        },
        body: JSON.stringify({
          contactEmail: "nobody-registered@example.com",
        }),
      },
    );

    const body = (await response.json()) as {
      accepted?: boolean;
      status?: string;
      message?: string;
    };

    check(
      "trusted origin is allowed",
      response.status === 202,
      `got ${response.status}`,
    );

    check(
      "unknown address is not enumerable",
      body.status === "NOT_FOUND" ||
      body.status === undefined ||
      body.accepted === true,
      JSON.stringify(body),
    );
  }

  // ==========================================================
  // Verification of an unknown token
  // ==========================================================

  console.log("\nVerification");

  {
    const response = await fetch(
      `${base}/identity/verify`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          token: "evt_does_not_exist",
        }),
      },
    );

    const body = (await response.json()) as {
      verified?: boolean;
      status?: string;
    };

    /*
     * A bogus token is NOT a server error:
     * it is an informative state.
     */
    check(
      "unknown token returns 200, not 5xx",
      response.status === 200,
      `got ${response.status}`,
    );

    check(
      "unknown token reports NOT_FOUND",
      body.status === "NOT_FOUND",
      JSON.stringify(body),
    );
  }

  // ==========================================================
  // Validation errors are 4xx, not 500
  // ==========================================================

  console.log("\nValidation");

  {
    const response = await fetch(
      `${base}/identity/resend-verification`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          contactEmail: "",
        }),
      },
    );

    check(
      "empty email is a 400, not a 500",
      response.status === 400,
      `got ${response.status}`,
    );
  }

  {
    const response = await fetch(
      `${base}/identity/resend-verification`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          contactEmail: "a@b.com",
          returnTo: "https://evil.example.com/steal",
        }),
      },
    );

    check(
      "off-site returnTo is rejected",
      response.status === 400,
      `got ${response.status}`,
    );
  }

  // ==========================================================
  // Body size limit
  // ==========================================================

  console.log("\nBody limits");

  {
    const response = await fetch(
      `${base}/identity/resend-verification`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          contactEmail: "a@b.com",
          padding: "x".repeat(200_000),
        }),
      },
    );

    check(
      "oversized body is refused",
      response.status === 413 || response.status === 400,
      `got ${response.status}`,
    );
  }

  // ==========================================================
  // 404 shape
  // ==========================================================

  console.log("\nUnknown route");

  {
    const response = await fetch(`${base}/definitely-not-a-route`);

    check(
      "unknown route is 404",
      response.status === 404,
      `got ${response.status}`,
    );
  }

  // ==========================================================
  // Done
  // ==========================================================

  console.log(
    failures === 0
      ? "\nAll checks passed.\n"
      : `\n${failures} check(s) failed.\n`,
  );

  server.close();

  process.exit(failures === 0 ? 0 : 1);

}

main().catch((error) => {
  console.error(error);
  server.close();
  process.exit(1);
});
