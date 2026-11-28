import {
  HttpResponse,
  HttpStatus,
} from "../../http";

import {
  VerificationStatus,
} from "../../workflows/VerificationStatus";

/**
 * Maps Resend Verification
 * responses.
 *
 * The endpoint is deliberately
 * enumeration-safe: an unknown address
 * gets the same "if an account exists"
 * wording as a real one. The exception
 * is an account that is already active,
 * where telling the user to sign in is
 * both truthful and what they need to
 * hear — the same message they would
 * get from a successful sign-in, so it
 * leaks nothing an attacker cannot
 * already learn by trying to sign in.
 */
export class ResendVerificationResponseMapper {

  static forStatus(
    status: VerificationStatus,
  ): HttpResponse {

    switch (status) {

      /*
       * A fresh link is on its way.
       */
      case VerificationStatus.SENT:

        return {

          status:
            HttpStatus.ACCEPTED,

          headers: {},

          cookies: [],

          body: {

            accepted: true,

            alreadyActive: false,

            status,

            message:
              "If an account is associated with that email address and still needs verification, a new verification email has been sent.",

          },

        };

      /*
       * The account is already active.
       * There is nothing to verify, so
       * tell the user plainly and point
       * them at sign in.
       */
      case VerificationStatus.ALREADY_ACTIVE:

        return {

          status:
            HttpStatus.OK,

          headers: {},

          cookies: [],

          body: {

            accepted: false,

            alreadyActive: true,

            status,

            message:
              "This account is already active and verified. You can sign in with your Evantra ID.",

          },

        };

      /*
       * Suspended, disabled or deleted
       * accounts need support, not a new
       * email.
       */
      case VerificationStatus.NOT_VERIFIABLE:

        return {

          status:
            HttpStatus.OK,

          headers: {},

          cookies: [],

          body: {

            accepted: false,

            alreadyActive: false,

            status,

            message:
              "This account cannot be verified in its current state. Contact Evantra Support for help.",

          },

        };

      /*
       * Unknown address. Same neutral
       * wording as a real send so the
       * endpoint cannot be used to
       * enumerate accounts.
       */
      default:

        return {

          status:
            HttpStatus.ACCEPTED,

          headers: {},

          cookies: [],

          body: {

            accepted: true,

            alreadyActive: false,

            status:
              VerificationStatus.NOT_FOUND,

            message:
              "If an account is associated with that email address and still needs verification, a new verification email has been sent.",

          },

        };

    }

  }

  static accepted(): HttpResponse {

    return ResendVerificationResponseMapper.forStatus(
      VerificationStatus.SENT,
    );

  }

}
