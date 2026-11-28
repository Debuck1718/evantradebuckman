import {
  NextFunction,
  Request,
  Response,
} from "express";

import {
  ErrorMiddleware,
} from "../../middleware/ErrorMiddleware";

/**
 * Global Express error handler.
 *
 * Delegates to the single shared
 * ErrorMiddleware so there is exactly
 * one place that decides how an error
 * becomes a status code.
 *
 * This class previously carried its own
 * copy of the mapping logic, and the two
 * copies disagreed: this one answered a
 * missing session with 404 while the
 * middleware answered 401, so which
 * status a caller saw depended on which
 * one happened to be mounted. Keeping a
 * single implementation removes that
 * class of bug.
 */
export class ExpressErrorHandler {

  static handle(

    error: unknown,

    request: Request,

    response: Response,

    next: NextFunction,

  ): void {

    ErrorMiddleware(
      error,
      request,
      response,
      next,
    );

  }

}
