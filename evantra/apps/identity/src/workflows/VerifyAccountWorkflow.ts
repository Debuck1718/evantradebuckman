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

  AuditAction,

  AuditSeverity,

  AuditService,

} from "../audit";

import {
  VerificationStatus,
} from "./VerificationStatus";

/**
 * Coordinates the verification
 * of an Evantra Account.
 *
 * This workflow confirms a
 * verification request and
 * activates the associated account.
 *
 * Verification is deliberately
 * idempotent. Opening the link from
 * the email a second time — a very
 * common thing to do — must tell the
 * visitor that the account is already
 * verified instead of throwing an
 * error that reads like the account
 * is broken.
 */
export class VerifyAccountWorkflow {

  constructor(
    private readonly accounts: AccountService,
    private readonly audit:
      AuditService,
    private readonly verifications: VerificationService
  ) { }

  /**
   * Executes the account
   * verification workflow.
   */
  async execute(
    token: string
  ): Promise<VerificationStatus> {

    // Find verification request.
    const verification =
      await this.verifications.findByToken(
        token
      );

    if (!verification) {
      /*
       * The token is unknown, already
       * consumed or malformed. Callers
       * render this as an informative
       * state, never as a failure.
       */
      return VerificationStatus.NOT_FOUND;
    }

    // Find account.
    const account =
      await this.accounts.findById(
        verification.accountId
      );

    if (!account) {
      return VerificationStatus.NOT_FOUND;
    }

    // ======================================================
    // Already Active
    // ======================================================

    /*
     * The link may still be sitting in
     * an inbox long after the account
     * was activated on another device.
     * Consume the now-useless token so
     * it cannot be replayed, then report
     * the truthful state.
     */
    if (
      account.getStatus() ===
      AccountStatus.ACTIVE
    ) {

      if (!verification.isVerified()) {
        await this.verifications.delete(
          verification.id
        );
      }

      return VerificationStatus.ALREADY_VERIFIED;

    }

    // ======================================================
    // Not Verifiable
    // ======================================================

    if (
      account.getStatus() !==
      AccountStatus.PENDING_VERIFICATION
    ) {
      /*
       * Suspended, disabled or deleted
       * accounts cannot be completed by
       * clicking a link. This is a real
       * refusal, but the HTTP layer
       * still explains it in plain
       * language.
       */
      return VerificationStatus.NOT_VERIFIABLE;
    }

    // ======================================================
    // Expired
    // ======================================================

    if (verification.hasExpired()) {
      return VerificationStatus.EXPIRED;
    }

    // Consume the token only after the account state is valid.
    await this.verifications.verify(
      verification
    );

    // Activate account.
    await this.accounts.activate(
      account
    );

    await this.audit.record({

      accountId:

        account.id,

      action:

        AuditAction.ACCOUNT_VERIFIED,

      severity:

        AuditSeverity.INFO,

    });

    return VerificationStatus.VERIFIED;
  }
}
