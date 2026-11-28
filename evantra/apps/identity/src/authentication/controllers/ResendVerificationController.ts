import {
  HttpController,
  HttpRequest,
  HttpResponse,
} from "../../http";

import {
  ResendVerificationWorkflow,
} from "../../workflows";

import {
  ResendVerificationRequest,
} from "../requests";

import {
  ResendVerificationRequestValidator,
} from "../validation";

import {
  ResendVerificationResponseMapper,
} from "../responses";

/**
 * Sends a new account
 * verification email.
 *
 * An account that is already active
 * is reported as such so the visitor
 * is told to sign in instead of being
 * left staring at a form that appears
 * to do nothing.
 */
export class ResendVerificationController
  implements HttpController {

  constructor(

    private readonly resend:
      ResendVerificationWorkflow,

  ) { }

  async handle(
    request:
      HttpRequest<
        ResendVerificationRequest
      >,
  ): Promise<HttpResponse> {

    ResendVerificationRequestValidator
      .validate(

        request.body,

      );

    const status =
      await this.resend.execute({

        contactEmail:

          request.body.contactEmail
            .trim()
            .toLowerCase(),

        returnTo:

          request.body.returnTo ?? null,

      });

    return ResendVerificationResponseMapper
      .forStatus(status);

  }

}
