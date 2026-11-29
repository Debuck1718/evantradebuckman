import {
  NextFunction,
  Request,
  Response,
} from "express";

import {
  HttpError,
  HttpStatus,
} from "../";

import {
  SessionError,
} from "../../session/errors";

import {
  AuthenticationError,
} from "../../authentication/errors";

/**
 * Maps a domain failure message onto
 * an HTTP status.
 *
 * Before this existed, every domain
 * error — "Client slug already exists",
 * "You do not own this client", a
 * validator rejecting a body — reached
 * the client as 500 Internal Server
 * Error. That is wrong twice over: it
 * tells the caller the provider is
 * broken when the request was at
 * fault, and it turns ordinary user
 * mistakes into pages that make the
 * product look unreliable.
 *
 * Only messages that are safe to show
 * to the caller are recognised here;
 * anything unrecognised stays a 500
 * and is logged without leaking
 * internals.
 */
const CLIENT_ERROR_PATTERNS: Array<
  [RegExp, HttpStatus]
> = [
    // ------------------------------------------------------
    // Validation
    // ------------------------------------------------------
    [/\bis required\b/i, HttpStatus.BAD_REQUEST],
    [/\bmust be\b/i, HttpStatus.BAD_REQUEST],
    [/\bminimum\b/i, HttpStatus.BAD_REQUEST],
    [/\bmaximum\b/i, HttpStatus.BAD_REQUEST],
    [/\binvalid\b/i, HttpStatus.BAD_REQUEST],
    [/\bmalformed\b/i, HttpStatus.BAD_REQUEST],
    [/\bnot a valid\b/i, HttpStatus.BAD_REQUEST],
    [/\bpasswords? must match\b/i, HttpStatus.BAD_REQUEST],

    // ------------------------------------------------------
    // Conflicts
    // ------------------------------------------------------
    [/\balready exists\b/i, HttpStatus.CONFLICT],
    [/\balready registered\b/i, HttpStatus.CONFLICT],
    [/\balready been\b/i, HttpStatus.CONFLICT],

    // ------------------------------------------------------
    // Ownership / authentication
    // ------------------------------------------------------
    [/\bnot authenticated\b/i, HttpStatus.UNAUTHORIZED],
    [/\bauthenticated session\b/i, HttpStatus.UNAUTHORIZED],
    [/\bdo not own\b/i, HttpStatus.FORBIDDEN],
    [/\bnot permitted\b/i, HttpStatus.FORBIDDEN],
    [/\bforbidden\b/i, HttpStatus.FORBIDDEN],

    // ------------------------------------------------------
    // Missing resources
    // ------------------------------------------------------
    [/\bnot found\b/i, HttpStatus.NOT_FOUND],

    // ------------------------------------------------------
    // State conflicts
    // ------------------------------------------------------
    [/\bcannot\b/i, HttpStatus.CONFLICT],
    [/\bexpired\b/i, HttpStatus.GONE],
  ];

/**
 * Narrows a body-parser rejection.
 *
 * body-parser errors carry `type` and
 * `status`/`statusCode` but are plain
 * Error instances; checking for the shape
 * is safer across versions than importing
 * the internal class.
 */
function isBodyParserError(
  error: unknown,
): error is Error & { type: string } {

  if (!(error instanceof Error)) {
    return false;
  }

  const candidate = error as {
    type?: unknown;
    status?: unknown;
    statusCode?: unknown;
  };

  return (
    typeof candidate.type === "string" &&
    (candidate.type.startsWith("entity.") ||
      candidate.type === "encoding.unsupported" ||
      candidate.type === "charset.unsupported" ||
      candidate.type === "request.aborted") &&
    (typeof candidate.status === "number" ||
      typeof candidate.statusCode === "number")
  );

}

/**
 * Errors whose message is internal
 * implementation detail and must never
 * reach the caller.
 */
function isSafeToExpose(message: string): boolean {
  if (!message || message.length > 300) {
    return false;
  }

  /*
   * Stack traces, SQL fragments and
   * driver errors are internal. A
   * message that mentions a table,
   * schema, relation or connection
   * string is not a user-facing
   * message, whatever it says.
   */
  if (
    /\bat\s+\w+\s*\(/.test(message) ||
    /\b(select|insert|update|delete)\b\s+(into\s+)?[\w."]+\s/i.test(message) ||
    /\brelation\s+"[\w."]+"/i.test(message) ||
    /\b(password|secret|token|salt|hash)\s*[=:]/i.test(message)
  ) {
    return false;
  }

  return true;
}

/**
 * Global HTTP error handler.
 *
 * Converts Domain and OAuth
 * exceptions into HTTP responses.
 */
export function ErrorMiddleware(

  error: unknown,

  _request: Request,

  response: Response,

  _next: NextFunction,

): void {

  if (error instanceof HttpError) {

    response
      .status(
        error.status,
      )
      .json({

        error: {
          code:
            HttpStatus[
            error.status
            ],

          message:
            error.message,

        },

      });

    return;

  }

  if (error instanceof SessionError) {

    /*
     * A missing session is an authentication
     * condition, not a missing resource.
     *
     * "session_not_found" is returned when the
     * browser presents a stale, expired or
     * unknown session cookie. Answering 404
     * made the front end treat a normal
     * signed-out state as a broken route and
     * also tripped server logs and monitors
     * with false 404 alerts.
     *
     * Every session failure that simply means
     * "you are not signed in" must be 401 so
     * callers can react by sending the visitor
     * to sign in again.
     */
    const unauthorizedCodes = [
      "session_not_found",
      "session_expired",
      "session_idle_timeout",
      "session_locked",
      "session_revoked",
      "session_terminated",
      "step_up_required",
    ];

    const status =
      unauthorizedCodes.includes(
        error.error,
      )
        ? HttpStatus.UNAUTHORIZED
        : HttpStatus.BAD_REQUEST;

    response
      .status(status)
      .json({

        error: {
          code:
            error.error,

          message:
            error.description,

        },

      });

    return;

  }

  if (error instanceof AuthenticationError) {

    response
      .status(error.status)
      .json({

        error: {
          code:
            error.code,

          message:
            error.message,

        },

      });

    return;

  }

  // ======================================================
  // Body Parser Errors
  // ======================================================

  /*
   * body-parser rejects oversized or
   * malformed payloads by throwing its own
   * error objects, which are not HttpError
   * instances. They used to fall through to
   * the 500 branch, so an attacker could
   * generate a stack of 500s — exactly the
   * metric that pages an on-call engineer —
   * just by posting a large body.
   *
   * These are client errors and must say so.
   */
  if (isBodyParserError(error)) {

    const status =
      error.type === "entity.too.large"
        ? HttpStatus.PAYLOAD_TOO_LARGE
        : HttpStatus.BAD_REQUEST;

    response
      .status(status)
      .json({

        error: {

          code: HttpStatus[status],

          message:
            error.type === "entity.too.large"
              ? "The request body is too large."
              : "The request body could not be read.",

          /*
           * Naming the parser failure in a
           * machine-readable field lets the
           * caller tell a malformed body
           * (entity.parse.failed) apart from
           * an unsupported content type
           * (encoding.unsupported) instead of
           * guessing from prose.
           */
          type: error.type,

        },

      });

    return;

  }

  // ======================================================
  // Domain Validation Errors
  // ======================================================

  /*
   * Validators and aggregate
   * invariants throw plain Error
   * instances with messages written
   * for humans ("Application slug is
   * required."). Those are the
   * caller's fault, not ours, and
   * must not be reported as 500.
   */
  if (error instanceof Error) {

    const message =
      error.message?.trim() ?? "";

    if (isSafeToExpose(message)) {

      for (const [pattern, status] of CLIENT_ERROR_PATTERNS) {

        if (pattern.test(message)) {

          response
            .status(status)
            .json({

              error: {
                code:
                  HttpStatus[status],

                message,

              },

            });

          return;

        }

      }

    }

  }

  //
  // Unexpected Errors
  //
  console.error(error);

  response
    .status(500)
    .json({

      error: {
        code:
          "INTERNAL_SERVER_ERROR",

        message:
          "An unexpected error occurred.",

      },

    });

}
