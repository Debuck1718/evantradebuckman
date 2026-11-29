import {
  NextFunction,
  Request,
  Response,
} from "express";

import {
  rateLimit,
  ipKeyGenerator,
  type RateLimitRequestHandler,
} from "express-rate-limit";

import {
  HttpStatus,
} from "../HttpStatus";

/**
 * Matches an IPv6 address.
 */
const IPV6_SUBNET = /:/;

/**
 * Rate limiting for Evantra Identity.
 *
 * The service is the front door for
 * every Evantra product, so it is the
 * single most attractive target in the
 * estate. Credential stuffing, password
 * spraying, verification-mail
 * amplification and client-registration
 * abuse all begin here.
 *
 * Limits are applied per route family
 * rather than globally: one strict global
 * limit would break legitimate token
 * refreshes and session heartbeats, while
 * one loose limit would let an attacker
 * hammer the password endpoint for as
 * long as they liked.
 */

function isEnabled(): boolean {
  /*
   * Rate limiting is switched off only
   * when explicitly asked for in an
   * isolated test run. It is on
   * everywhere else, including local
   * development, because a limiter that
   * is never exercised never ships
   * working.
   */
  return process.env.EVANTRA_RATE_LIMIT_DISABLED !== "true";
}

function limiter(options: {
  windowMs: number;
  limit: number;
  message: string;
}): RateLimitRequestHandler {

  return rateLimit({
    windowMs: options.windowMs,

    limit: options.limit,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    /*
     * express-rate-limit's default key is
     * the client address, normalised to the
     * /64 subnet for IPv6. That is the right
     * bucket on one machine, and the wrong one
     * behind a proxy that does not publish the
     * caller's address: every visitor shares
     * one bucket, so a handful of sign-ins
     * from anywhere can lock out everybody.
     *
     * IPv6 keeps the subnet key (one host can
     * rotate through a /64 for free). IPv4 is
     * counted per address. Anything
     * unparseable is bucketed as a whole-group
     * "unknown", which fails closed rather
     * than letting it escape the limiter.
     */
    keyGenerator: (request) =>
      IPV6_SUBNET.test(request.ip ?? "")
        ? ipKeyGenerator(request.ip ?? "")
        : request.ip || "unknown",

    /*
     * The application already resolves
     * the real client address from a
     * bounded proxy list (see
     * configureExpress). We only suppress
     * the "missing trust proxy" style
     * warnings, never the IP validation,
     * so a malformed address is still
     * reported.
     */
    validate: {
      trustProxy: false,
      xForwardedForHeader: false,
    },

    /*
     * Health probes must never be counted;
     * a noisy readiness check would
     * otherwise consume the allowance of
     * the orchestrator's egress address
     * and take the service down as soon as
     * it became healthy.
     */
    skip: (request) =>
      request.path === "/health" ||
      request.path === "/ready",

    handler: (
      _request: Request,
      response: Response,
    ) => {

      response
        .status(HttpStatus.TOO_MANY_REQUESTS)
        .setHeader("Retry-After", "60")
        .json({

          error: {

            code: "TOO_MANY_REQUESTS",

            message: options.message,

          },

        });

    },
  });
}

/**
 * Credential endpoints.
 *
 * A human signs in a handful of times an
 * hour. Anything above ten attempts in
 * five minutes from one address is either
 * a typo storm or an attack, and both are
 * better served by a short wait.
 */
export const AuthenticationRateLimit = limiter({
  windowMs: 5 * 60 * 1000,
  limit: 10,
  message:
    "Too many sign-in attempts. Wait a few minutes and try again.",
});

/**
 * Account creation.
 *
 * Registration is expensive (password
 * hashing) and is the entry point for
 * spam accounts.
 */
export const RegistrationRateLimit = limiter({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message:
    "Too many accounts created from this address. Try again later.",
});

/**
 * Outbound email triggers.
 *
 * Verification resend and password
 * recovery both send mail to an address
 * the caller chooses. Without a limit the
 * provider can be turned into a spam
 * relay pointed at a third party.
 */
export const EmailDeliveryRateLimit = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message:
    "Too many emails requested. Wait a few minutes before asking for another.",
});

/**
 * Token and OAuth endpoints.
 *
 * Called by servers, so the ceiling is
 * higher — but still bounded, because an
 * unbounded token endpoint is an
 * unbounded authorization-code guessing
 * oracle.
 */
export const TokenRateLimit = limiter({
  windowMs: 60 * 1000,
  limit: 300,
  message:
    "Too many token requests. Slow down and retry.",
});

/**
 * Session validation / touch.
 */
export const SessionRateLimit = limiter({
  windowMs: 60 * 1000,
  limit: 600,
  message:
    "Too many session requests. Slow down and retry.",
});

/**
 * Client (OAuth application) management.
 */
export const ClientManagementRateLimit = limiter({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  message:
    "Too many application management requests. Try again later.",
});

/**
 * Coarse guard for every other route.
 */
export const GlobalRateLimit = limiter({
  windowMs: 60 * 1000,
  limit: 600,
  message:
    "Too many requests. Slow down and retry.",
});

/**
 * Applies a limiter only when rate
 * limiting has not been disabled for the
 * current process.
 */
export function whenEnabled(
  middleware: RateLimitRequestHandler,
) {
  return (
    request: Request,
    response: Response,
    next: NextFunction,
  ) => {

    if (!isEnabled()) {
      next();
      return;
    }

    middleware(request, response, next);

  };
}
