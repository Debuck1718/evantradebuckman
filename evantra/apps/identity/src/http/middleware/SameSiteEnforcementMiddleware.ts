import {
  NextFunction,
  Request,
  Response,
} from "express";

import {
  HttpStatus,
} from "../HttpStatus";

/**
 * Same-site request enforcement for
 * cookie-authenticated endpoints.
 *
 * The session cookie is HttpOnly, so
 * JavaScript cannot read it — but the
 * browser still attaches it to any
 * request a third-party site can make.
 * That is exactly the setup for:
 *
 *   • login CSRF: the victim is silently
 *     signed in to the attacker's account;
 *
 *   • OAuth code injection: a crafted
 *     /oauth/authorize URL is navigated to
 *     inside the victim's browser, so an
 *     authorization code bound to the
 *     attacker's client lands somewhere it
 *     should not;
 *
 *   • forced consent.
 *
 * Checking the Origin (falling back to
 * Referer) against the trusted origin
 * list blocks all three without a token
 * dance, and without breaking server-to-
 * server callers that present no cookie
 * at all.
 *
 * The check is deliberately absent for
 * requests that carry an Authorization
 * header: those prove possession of a
 * bearer credential, which a browser will
 * not attach automatically.
 */
export function SameSiteEnforcementMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {

  /*
   * Safe methods do not change state.
   * /oauth/authorize is a GET that DOES
   * create a grant, so it is checked
   * explicitly below.
   */
  const mutating =
    request.method !== "GET" &&
    request.method !== "HEAD" &&
    request.method !== "OPTIONS";

  const isAuthorize =
    request.path === "/oauth/authorize" ||
    request.path.endsWith("/oauth/authorize");

  if (!mutating && !isAuthorize) {
    next();
    return;
  }

  /*
   * OAuth endpoints that authenticate the
   * client with a secret or a PKCE proof
   * are not CSRF-reachable in any
   * meaningful sense, and are called by
   * servers that send neither Origin nor
   * Referer.
   */
  if (hasBearerCredential(request)) {
    next();
    return;
  }

  const origin =
    request.headers.origin ??
    refererOrigin(request.headers.referer);

  /*
   * No Origin and no Referer: a
   * non-browser client. Those cannot be
   * CSRF'd, because there is no ambient
   * cookie to abuse. The session is still
   * validated by the endpoint itself.
   */
  if (!origin) {
    next();
    return;
  }

  const trusted = trustedOrigins();

  if (trusted.length === 0 || isTrusted(origin, trusted)) {
    next();
    return;
  }

  response
    .status(HttpStatus.FORBIDDEN)
    .json({

      error: {

        code: "INVALID_ORIGIN",

        message:
          "This request did not originate from an Evantra application.",

      },

    });

}

function hasBearerCredential(request: Request): boolean {

  const authorization =
    request.headers.authorization;

  if (
    typeof authorization === "string" &&
    /^bearer\s+\S+/i.test(authorization)
  ) {
    return true;
  }

  /*
   * Confidential clients authenticate
   * with client_secret at the token
   * endpoint. Their requests are not
   * cookie-authenticated and must pass.
   */
  const body = request.body as
    | { client_secret?: unknown; grant_type?: unknown }
    | undefined;

  if (
    body &&
    typeof body.client_secret === "string" &&
    body.client_secret.length > 0
  ) {
    return true;
  }

  return false;

}

function refererOrigin(referer: string | undefined): string | null {

  if (!referer) {
    return null;
  }

  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }

}

function isTrusted(
  origin: string,
  trusted: string[],
): boolean {

  let parsed: URL;

  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  const normalized =
    parsed.origin.toLowerCase();

  return trusted.some(
    (candidate) =>
      candidate.toLowerCase() === normalized,
  );

}

/**
 * Origins the browser-facing product is
 * allowed to call from.
 *
 * Mirrors the CORS allow-list so the two
 * cannot drift apart.
 */
function trustedOrigins(): string[] {

  const configured =
    process.env.EVANTRA_ALLOWED_ORIGINS
      ?.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean);

  if (configured?.length) {
    return configured;
  }

  return [
    "https://identity.evantradebuckman.com",
    "https://workspace.evantradebuckman.com",
    "https://www.evantradebuckman.com",
    "https://evantradebuckman.com",
    "http://localhost:3000",
    "http://localhost:3001",
  ];

}
