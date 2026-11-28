import {
  HttpResponse,
  HttpStatus,
} from "../../http";

import {
  VerificationStatus,
} from "../../workflows/VerificationStatus";

/**
 * Maps account verification
 * responses.
 *
 * Verification is idempotent from the
 * visitor's point of view, so every
 * outcome that simply states "this is
 * where your account stands" is a
 * success response with an explicit
 * status. Only states that genuinely
 * cannot be acted upon keep their
 * message without pretending the
 * account is broken.
 */
export class VerificationResponseMapper {

  static forStatus(
    status: VerificationStatus,
  ): HttpResponse {

    switch (status) {

      /*
       * The link was valid and the
       * account is now active.
       */
      case VerificationStatus.VERIFIED:

        return {

          status:
            HttpStatus.OK,

          headers: {},

          cookies: [],

          body: {

            verified: true,

            alreadyVerified: false,

            status,

            message:
              "Your Evantra ID is verified. You can sign in now.",

          },

        };

      /*
       * The link was already used (or
       * the account was verified on
       * another device). This is good
       * news, not an error.
       */
      case VerificationStatus.ALREADY_VERIFIED:

        return {

          status:
            HttpStatus.OK,

          headers: {},

          cookies: [],

          body: {

            verified: true,

            alreadyVerified: true,

            status,

            message:
              "Your Evantra ID is already verified. Sign in to continue.",

          },

        };

      /*
       * The token is unknown or was
       * replaced by a newer one.
       */
      case VerificationStatus.NOT_FOUND:

        return {

          status:
            HttpStatus.OK,

          headers: {},

          cookies: [],

          body: {

            verified: false,

            alreadyVerified: false,

            status,

            message:
              "This verification link is no longer valid. Request a new verification email to continue.",

          },

        };

      case VerificationStatus.EXPIRED:

        return {

          status:
            HttpStatus.OK,

          headers: {},

          cookies: [],

          body: {

            verified: false,

            alreadyVerified: false,

            status,

            message:
              "This verification link has expired. Request a new verification email to continue.",

          },

        };

      /*
       * Locked, suspended, disabled or
       * deleted accounts cannot be
       * activated by email.
       */
      case VerificationStatus.NOT_VERIFIABLE:

        return {

          status:
            HttpStatus.OK,

          headers: {},

          cookies: [],

          body: {

            verified: false,

            alreadyVerified: false,

            status,

            message:
              "This account cannot be verified in its current state. Contact Evantra Support if you believe this is a mistake.",

          },

        };

      default:

        return {

          status:
            HttpStatus.OK,

          headers: {},

          cookies: [],

          body: {

            verified: false,

            alreadyVerified: false,

            status,

            message:
              "We could not complete the verification request.",

          },

        };

    }

  }

  /**
   * Kept for backwards compatibility
   * with callers that only need the
   * happy path.
   */
  static success(): HttpResponse {

    return VerificationResponseMapper.forStatus(
      VerificationStatus.VERIFIED,
    );

  }

}
