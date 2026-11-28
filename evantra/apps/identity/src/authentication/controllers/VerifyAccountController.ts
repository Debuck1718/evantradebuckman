import {
  HttpController,
  HttpRequest,
  HttpResponse,
} from "../../http";

import {
  VerifyAccountWorkflow,
} from "../../workflows";

import {
  VerifyAccountRequest,
} from "../requests";

import {
  VerifyAccountRequestValidator,
} from "../validation";

import {
  VerificationResponseMapper,
} from "../responses";

/**
 * Handles account verification.
 *
 * Verification is idempotent: a link
 * that has already been used, a stale
 * link or a link for an active account
 * is reported as a status, not as a
 * server error.
 */
export class VerifyAccountController
  implements HttpController {
  constructor(
    private readonly verify:
      VerifyAccountWorkflow,
  ) { }

  async handle(
    request: HttpRequest<VerifyAccountRequest>,
  ): Promise<HttpResponse> {

    VerifyAccountRequestValidator.validate(
      request.body,
    );

    const status =
      await this.verify.execute(
        request.body.token.trim(),
      );

    return VerificationResponseMapper.forStatus(
      status,
    );
  }
}
