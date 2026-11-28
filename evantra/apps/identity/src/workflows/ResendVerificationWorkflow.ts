import {
  AccountService,
} from "../account";

import {
  AccountStatus,
} from "../account/AccountStatus";

import {
  VerificationService,
} from "../verification";

import {
  CommunicationService,
} from "../communication";

import {
  IdGenerator,
} from "../platform/IdGenerator";

import {
  TokenGenerator,
} from "../platform/TokenGenerator";

import {
  Clock,
} from "../platform/Clock";

import {
  VerificationStatus,
} from "./VerificationStatus";

/**
 * Sends a new account
 * verification request.
 *
 * A visitor who asks for a
 * verification email on an account
 * that is already active used to be
 * told nothing at all, which made the
 * form look broken. The workflow now
 * reports the real state so the
 * product can say "your account is
 * already active — sign in" instead.
 */
export class ResendVerificationWorkflow {

  constructor(
    private readonly accounts:
      AccountService,

    private readonly verifications:
      VerificationService,

    private readonly communication:
      CommunicationService,

    private readonly ids:
      IdGenerator,

    private readonly tokens:
      TokenGenerator,

    private readonly clock:
      Clock,
  ) { }

  async execute(params: {
    contactEmail: string;
    returnTo?: string | null;
  }): Promise<VerificationStatus> {

    // ======================================================
    // Find Account
    // ======================================================

    const account =
      await this.accounts.findByContactEmail(
        params.contactEmail,
      );

    // Prevent account enumeration.
    if (!account) {
      return VerificationStatus.NOT_FOUND;
    }

    // ======================================================
    // Already Active
    // ======================================================

    /*
     * No email is sent for an active
     * account: there is nothing to
     * verify, and continuing to mail
     * the address would let an attacker
     * use this endpoint as a mail
     * amplification relay. The caller
     * is told the account is ready to
     * sign in.
     */
    if (
      account.getStatus() ===
      AccountStatus.ACTIVE
    ) {
      return VerificationStatus.ALREADY_ACTIVE;
    }

    // ======================================================
    // Not Verifiable
    // ======================================================

    if (
      account.getStatus() !==
      AccountStatus.PENDING_VERIFICATION
    ) {
      return VerificationStatus.NOT_VERIFIABLE;
    }

    // ======================================================
    // Remove Existing Verification
    // ======================================================

    const existing =
      await this.verifications.findByAccountId(
        account.id,
      );

    if (existing) {
      await this.verifications.delete(
        existing.id,
      );
    }

    // ======================================================
    // Create New Verification
    // ======================================================

    const verification =
      await this.verifications.create({

        id:
          this.ids.verification(),

        accountId:
          account.id,

        token:
          this.tokens.verification(),

        expiresAt:
          this.clock.afterMinutes(30),
      });

    // ======================================================
    // Notify User
    // ======================================================

    await this.communication
      .sendAccountVerification({

        contactEmail:
          account
            .contactEmail
            .value(),

        evantraId:
          account
            .evantraId
            .value(),

        token:
          verification.token,

        expiresAt:
          verification.expiresAt,

        returnTo:
          params.returnTo ?? null,
      });

    return VerificationStatus.SENT;
  }
}
