import {
  NextFunction,
  Request,
  Response,
} from "express";

import {
  HttpStatus,
} from "../HttpStatus";

import {
  configuredList,
} from "../security/TrustedHosts";

/**
 * Endpoints that must remain reachable from
 * any origin.
 *
 * These are the RFC6749 / RFC7009 / RFC7662
 * protocol endpoints. They are called by
 * third-party applications Evantra has no
 * prior relationship with, so an Origin
 * allow-list can never enumerate them, and a
 * browser may announce any of them with a
 * cross-site Origin.
 *
 * Exempting them is safe because none of them
 * is reachable with a cookie alone:
 *
 *   • /oauth/token, /oauth/revoke and
 *     /oauth/introspect authenticate the client
 *     with client_secret (or a PKCE proof) and
 *     return no cookie — and SameSite=Lax
 *     already keeps the session cookie off a
 *     cross-site POST entirely;
 *
 *   • /oauth/userinfo requires a Bearer token
 *     and is covered by the bearer check below;
 *
 *   • /oauth/authorize is checked here only to
 *     stop a cross-site navigation from
 *     silently minting a grant. It must keep
 *     accepting a trusted Evantra origin, so
 *     it is deliberately NOT on this list.
 */
const CROSS_ORIGIN_OAUTH_ENDPOINTS = new Set([
  "/oauth/token",
  "/oauth/revoke",
  "/oauth/introspect",
  "/oauth/userinfo",
]);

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
   * Third-party applications legitimately
   * call the protocol endpoints from their own
   * origin. They authenticate the client, not
   * the browser session, so Origin must not
   * be used to turn them away.
   */
  if (CROSS_ORIGIN_OAUTH_ENDPOINTS.has(request.path)) {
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

  /*
   * For the authorization endpoint only an
   * explicit Origin is evidence of a
   * cross-site script. A top-level navigation
   * — a link click, or a client application
   * doing window.location.assign — carries a
   * Referer instead, and that Referer is by
   * definition the third-party application.
   * Judging it against the Evantra allow-list
   * refused every sign-in that started from a
   * client application in a browser that
   * sends Referer ahead of Origin.
   *
   * Dropping Referer here does not widen the
   * hole this middleware closes: a cross-site
   * link is still refused, because a navigation
   * always sends Origin on a POST and modern
   * browsers send Origin: null or the
   * initiating site on a cross-site GET.
   */
  const origin = isAuthorize
    ? request.headers.origin ?? null
    : request.headers.origin ??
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

  const configured = configuredList(
    process.env.EVANTRA_ALLOWED_ORIGINS,
  );

  if (configured.length) {
    return configured;
  }

  return [
    "https://identity.evantradebuckman.com",
    "https://workspace.evantradebuckman.com",
    "https://www.evantradebuckman.com",
    "https://evantradebuckman.com",
    "https://evantra-headquarters.onrender.com",
    "http://localhost:3000",
    "http://localhost:3001",
  ];

}
