/**
 * Outcome of an account verification
 * request.
 *
 * Verification is idempotent from the
 * user's point of view: opening the same
 * link twice, or asking for a new link
 * after the account is already active, is
 * a normal thing to do and must never be
 * reported as a failure.
 *
 * The workflows therefore return a status
 * instead of throwing, and the HTTP layer
 * turns that status into an informative
 * message rather than an error.
 */
export enum VerificationStatus {
  /**
   * The verification request completed
   * and the account became active.
   */
  VERIFIED = "VERIFIED",

  /**
   * The account was already verified
   * before this request (for example the
   * visitor opened the same link twice).
   */
  ALREADY_VERIFIED = "ALREADY_VERIFIED",

  /**
   * The account exists and still needs
   * verification, but the verification
   * link has expired.
   */
  EXPIRED = "EXPIRED",

  /**
   * The account exists but can no longer
   * be verified through email (locked,
   * suspended, disabled or deleted).
   */
  NOT_VERIFIABLE = "NOT_VERIFIABLE",

  /**
   * No account is associated with the
   * supplied token or contact email.
   */
  NOT_FOUND = "NOT_FOUND",

  /**
   * A fresh verification email was sent.
   */
  SENT = "SENT",

  /**
   * The account is already active, so no
   * new email was sent. The user should
   * sign in instead.
   */
  ALREADY_ACTIVE = "ALREADY_ACTIVE",
}
