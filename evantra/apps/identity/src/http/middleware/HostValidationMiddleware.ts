import {
  NextFunction,
  Request,
  Response,
} from "express";

import {
  HttpStatus,
} from "../HttpStatus";

import {
  isIpLiteral,
  trustedHosts,
} from "../security/TrustedHosts";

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
 *
 * The allow-list itself lives in
 * security/TrustedHosts so host validation
 * and CORS cannot drift apart again — when
 * they did, the API host production is
 * served on was refused on every request.
 */
export function HostValidationMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {

  const allowed = trustedHosts();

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


