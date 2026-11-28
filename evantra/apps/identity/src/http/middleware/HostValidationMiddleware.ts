import {
  NextFunction,
  Request,
  Response,
} from "express";

import {
  HttpStatus,
} from "../HttpStatus";

/**
 * Rejects requests whose Host header
 * is not one the service answers for.
 *
 * An identity provider that echoes back
 * whatever Host it is given is a
 * password-reset-poisoning target: an
 * attacker sends a victim a link on
 * evil.example, the provider mails a
 * reset link containing
 * evil.example/reset?token=…, and the
 * token walks straight to the attacker.
 *
 * Rejecting unknown hosts outright is
 * the cheapest, most complete fix. Plain
 * IP literals and localhost are allowed
 * so health probes and direct container
 * health checks keep working.
 */
export function HostValidationMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {

  const allowed = allowedHosts();

  /*
   * No allow-list configured means the
   * caller has not told us its public
   * hostnames. Do not break the service
   * in that case; the rest of the header
   * hardening still applies.
   */
  if (allowed.length === 0) {
    next();
    return;
  }

  const host =
    ((request.headers.host ?? "").split(":")[0] ?? "")
      .trim()
      .toLowerCase();

  if (!host) {
    reject(response);
    return;
  }

  if (allowed.includes(host)) {
    next();
    return;
  }

  /*
   * Allow loopback and IP literals so
   * platform health checks that connect
   * directly to the container are not
   * rejected.
   */
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    isIpLiteral(host)
  ) {
    next();
    return;
  }

  reject(response);

}

function reject(response: Response): void {

  response
    .status(HttpStatus.BAD_REQUEST)
    .json({

      error: {

        code: "INVALID_HOST",

        message:
          "The request was sent to an unrecognised host.",

      },

    });

}

function isIpLiteral(host: string): boolean {

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return true;
  }

  return /^[0-9a-f:.]+$/i.test(host) && host.includes(":");

}

/**
 * Reads the allow-list from the
 * environment.
 *
 * EVANTRA_ALLOWED_HOSTS is a
 * comma-separated list of hostnames.
 * When it is unset we derive the hosts
 * from the origins and URLs the service
 * is already configured with, so a
 * correctly configured deployment needs
 * no extra variable.
 */
function allowedHosts(): string[] {

  const configured =
    process.env.EVANTRA_ALLOWED_HOSTS
      ?.split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);

  if (configured?.length) {
    return configured;
  }

  const derived: string[] = [];

  const sources = [
    process.env.EVANTRA_ALLOWED_ORIGINS,
    process.env.EVANTRA_IDENTITY_WEB_URL,
  ];

  for (const source of sources) {

    if (!source) {
      continue;
    }

    for (const entry of source.split(",")) {

      const value = entry.trim();

      if (!value) {
        continue;
      }

      try {
        derived.push(
          new URL(
            value.includes("://")
              ? value
              : `https://${value}`,
          ).hostname.toLowerCase(),
        );
      } catch {
        // Ignore malformed configuration rather than
        // refusing every request.
      }

    }

  }

  return Array.from(new Set(derived));

}
