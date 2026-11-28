import crypto from "node:crypto";

import {
  PkceVerifier,
} from "../../src/platform/PkceVerifier";

/**
 * Compares two strings without leaking
 * their contents through timing.
 *
 * `crypto.timingSafeEqual` throws when the
 * two buffers differ in length, so a
 * verifier of the wrong length — trivial to
 * send — used to crash the exchange and
 * surface as a 500 instead of the
 * `invalid_grant` RFC 6749 requires. Length
 * is compared first (itself not a secret,
 * since the challenge is public) and only
 * then the bytes.
 */
function constantTimeEquals(
  a: string,
  b: string,
): boolean {

  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");

  if (left.length !== right.length) {
    return false;
  }

  return crypto.timingSafeEqual(left, right);

}

/**
 * PKCE verifier using the
 * Node.js crypto module.
 *
 * RFC7636
 */
export class CryptoPkceVerifier
  implements PkceVerifier {

  /**
   * Verifies a PKCE
   * code verifier.
   */
  async verify(params: {

    codeVerifier: string;

    codeChallenge: string;

    method: "plain" | "S256";

  }): Promise<boolean> {

    /*
     * RFC 7636 §4.2 allows "plain", but RFC
     * 9700 (which obsoletes 7636) deprecates
     * it, and it offers no protection against
     * an attacker who can observe the
     * authorization request. An identity
     * provider should not accept a weaker
     * mode just because a legacy client asks
     * for it, so "plain" is refused outright.
     * Every Evantra SDK uses S256.
     */
    if (params.method !== "S256") {
      return false;
    }

    const verifier =
      params.codeVerifier?.trim() ?? "";

    /*
     * RFC 7636 §4.1: the verifier is 43–128
     * characters from the unreserved set.
     * Rejecting out-of-range values early
     * keeps malformed input away from the
     * hash comparison.
     */
    if (
      verifier.length < 43 ||
      verifier.length > 128 ||
      !/^[A-Za-z0-9\-._~]+$/.test(verifier)
    ) {
      return false;
    }

    const digest =
      crypto
        .createHash("sha256")
        .update(verifier, "utf8")
        .digest();

    const computed =
      digest
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

    return constantTimeEquals(
      computed,
      params.codeChallenge,
    );

  }

}
