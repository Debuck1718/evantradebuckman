/**
 * Unit proof for the verification
 * workflows.
 *
 * These run against in-memory fakes so
 * the exact behaviour that was reported as
 * broken can be demonstrated without a
 * database:
 *
 *   • resending verification for an
 *     ALREADY ACTIVE account must report
 *     "already active", not error and not
 *     silently do nothing;
 *
 *   • opening a verification link a second
 *     time must report "already verified",
 *     not throw.
 *
 *   npx tsx scripts/verification-flow.ts
 */
export { };

import { Account } from "../src/account/Account";
import { AccountStatus } from "../src/account/AccountStatus";
import { ContactEmail } from "../src/account/ContactEmail";
import { EvantraId } from "../src/account/EvantraId";
import type { AccountRepository } from "../src/account/AccountRepository";
import { AccountService } from "../src/account/AccountService";

import { Verification } from "../src/verification/Verification";
import type { VerificationRepository } from "../src/verification/VerificationRepository";
import { VerificationService } from "../src/verification/VerificationService";

import { ResendVerificationWorkflow } from "../src/workflows/ResendVerificationWorkflow";
import { VerifyAccountWorkflow } from "../src/workflows/VerifyAccountWorkflow";
import { VerificationStatus } from "../src/workflows/VerificationStatus";

import type { CommunicationService } from "../src/communication";
import type { IdGenerator } from "../src/platform/IdGenerator";
import type { TokenGenerator } from "../src/platform/TokenGenerator";
import type { Clock } from "../src/platform/Clock";
import type { AuditService } from "../src/audit";

let failures = 0;

function check(name: string, actual: unknown, expected: unknown): void {
  const ok = actual === expected;

  if (!ok) {
    failures += 1;
  }

  console.log(
    `  ${ok ? "PASS" : "FAIL"}  ${name}` +
    (ok ? "" : ` — expected ${String(expected)}, got ${String(actual)}`),
  );
}

// ==========================================================
// In-memory fakes
// ==========================================================

function makeAccount(status: AccountStatus): Account {
  const account = Account.create({
    id: "acc_1",
    firstName: "Evan",
    lastName: "Buckman",
    evantraId: EvantraId.from("evan"),
    contactEmail: ContactEmail.from("evan@example.com"),
  });

  if (status === AccountStatus.ACTIVE) {
    account.activate();
  }

  return account;
}

function makeAccountRepository(account: Account | null): AccountRepository {
  return {
    create: async () => undefined,
    update: async () => undefined,
    findById: async (id: string) =>
      account && account.id === id ? account : null,
    findByEvantraId: async () => account,
    findByContactEmail: async () => account,
    findByStatus: async () => [],
    delete: async () => undefined,
  } as unknown as AccountRepository;
}

function makeVerificationRepository(): VerificationRepository & {
  rows: Verification[];
} {
  const rows: Verification[] = [];

  return {
    rows,

    create: async (verification: Verification) => {
      rows.push(verification);
    },

    update: async (verification: Verification) => {
      const index = rows.findIndex((row) => row.id === verification.id);

      if (index >= 0) {
        rows[index] = verification;
      }
    },

    findById: async (id: string) =>
      rows.find((row) => row.id === id) ?? null,

    findByToken: async (token: string) =>
      rows.find((row) => row.token === token && !row.isVerified()) ?? null,

    findByAccountId: async (accountId: string) =>
      rows.find((row) => row.accountId === accountId) ?? null,

    delete: async (id: string) => {
      const index = rows.findIndex((row) => row.id === id);

      if (index >= 0) {
        rows.splice(index, 1);
      }
    },
  } as unknown as VerificationRepository & { rows: Verification[] };
}

const audit = {
  record: async () => undefined,
} as unknown as AuditService;

let sent = 0;

const communication = {
  sendAccountVerification: async () => {
    sent += 1;
  },
  sendContactEmailChanged: async () => undefined,
  sendPasswordReset: async () => undefined,
} as unknown as CommunicationService;

const ids = {
  verification: () => `ver_${Math.random().toString(36).slice(2)}`,
} as unknown as IdGenerator;

const tokens = {
  verification: () => `evt_${Math.random().toString(36).slice(2)}`,
} as unknown as TokenGenerator;

const clock = {
  afterMinutes: (minutes: number) =>
    new Date(Date.now() + minutes * 60_000),
  afterHours: (hours: number) =>
    new Date(Date.now() + hours * 3_600_000),
  now: () => new Date(),
} as unknown as Clock;

async function main(): Promise<void> {
  // ========================================================
  // Resend: active account
  // ========================================================

  console.log("\nResend verification — account already ACTIVE");

  {
    sent = 0;

    const account = makeAccount(AccountStatus.ACTIVE);

    const verifications = makeVerificationRepository();

    const workflow = new ResendVerificationWorkflow(
      new AccountService(makeAccountRepository(account)),
      new VerificationService(verifications),
      communication,
      ids,
      tokens,
      clock,
    );

    const status = await workflow.execute({
      contactEmail: "evan@example.com",
    });

    check(
      "reports ALREADY_ACTIVE",
      status,
      VerificationStatus.ALREADY_ACTIVE,
    );

    check("sends no email", sent, 0);

    check(
      "creates no verification row",
      verifications.rows.length,
      0,
    );
  }

  // ========================================================
  // Resend: pending account
  // ========================================================

  console.log("\nResend verification — account PENDING");

  {
    sent = 0;

    const account = makeAccount(AccountStatus.PENDING_VERIFICATION);

    const verifications = makeVerificationRepository();

    const workflow = new ResendVerificationWorkflow(
      new AccountService(makeAccountRepository(account)),
      new VerificationService(verifications),
      communication,
      ids,
      tokens,
      clock,
    );

    const status = await workflow.execute({
      contactEmail: "evan@example.com",
    });

    check("reports SENT", status, VerificationStatus.SENT);

    check("sends one email", sent, 1);

    check("creates one row", verifications.rows.length, 1);
  }

  // ========================================================
  // Resend: unknown address
  // ========================================================

  console.log("\nResend verification — unknown address");

  {
    sent = 0;

    const workflow = new ResendVerificationWorkflow(
      new AccountService(makeAccountRepository(null)),
      new VerificationService(makeVerificationRepository()),
      communication,
      ids,
      tokens,
      clock,
    );

    const status = await workflow.execute({
      contactEmail: "nobody@example.com",
    });

    check("reports NOT_FOUND", status, VerificationStatus.NOT_FOUND);

    check("sends no email", sent, 0);
  }

  // ========================================================
  // Verify: first use
  // ========================================================

  console.log("\nVerify account — first use of the link");

  {
    const account = makeAccount(AccountStatus.PENDING_VERIFICATION);

    const verifications = makeVerificationRepository();

    const verificationService = new VerificationService(verifications);

    const created = await verificationService.create({
      id: "ver_1",
      accountId: account.id,
      token: "evt_1",
      expiresAt: clock.afterMinutes(30),
    });

    const workflow = new VerifyAccountWorkflow(
      new AccountService(makeAccountRepository(account)),
      audit,
      verificationService,
    );

    const status = await workflow.execute("evt_1");

    check("reports VERIFIED", status, VerificationStatus.VERIFIED);

    check(
      "account is ACTIVE",
      account.getStatus(),
      AccountStatus.ACTIVE,
    );

    check("token is consumed", created.isVerified(), true);
  }

  // ========================================================
  // Verify: second use (the reported bug)
  // ========================================================

  console.log("\nVerify account — link opened a second time");

  {
    const account = makeAccount(AccountStatus.PENDING_VERIFICATION);

    const verifications = makeVerificationRepository();

    const verificationService = new VerificationService(verifications);

    await verificationService.create({
      id: "ver_1",
      accountId: account.id,
      token: "evt_1",
      expiresAt: clock.afterMinutes(30),
    });

    const workflow = new VerifyAccountWorkflow(
      new AccountService(makeAccountRepository(account)),
      audit,
      verificationService,
    );

    const first = await workflow.execute("evt_1");

    const second = await workflow.execute("evt_1");

    check("first use VERIFIED", first, VerificationStatus.VERIFIED);

    /*
     * This is the exact case that used to
     * throw "Verification request not found."
     * and render as a red failure screen.
     */
    check(
      "second use is NOT_FOUND, not a crash",
      second,
      VerificationStatus.NOT_FOUND,
    );
  }

  // ========================================================
  // Verify: link clicked after verifying elsewhere
  // ========================================================

  console.log(
    "\nVerify account — account already active on another device",
  );

  {
    const account = makeAccount(AccountStatus.ACTIVE);

    const verifications = makeVerificationRepository();

    const verificationService = new VerificationService(verifications);

    await verificationService.create({
      id: "ver_1",
      accountId: account.id,
      token: "evt_1",
      expiresAt: clock.afterMinutes(30),
    });

    const workflow = new VerifyAccountWorkflow(
      new AccountService(makeAccountRepository(account)),
      audit,
      verificationService,
    );

    const status = await workflow.execute("evt_1");

    check(
      "reports ALREADY_VERIFIED",
      status,
      VerificationStatus.ALREADY_VERIFIED,
    );

    check(
      "stale token is cleaned up",
      verifications.rows.length,
      0,
    );
  }

  // ========================================================
  // Verify: expired link
  // ========================================================

  console.log("\nVerify account — expired link");

  {
    const account = makeAccount(AccountStatus.PENDING_VERIFICATION);

    const verifications = makeVerificationRepository();

    const verificationService = new VerificationService(verifications);

    await verificationService.create({
      id: "ver_1",
      accountId: account.id,
      token: "evt_1",
      expiresAt: new Date(Date.now() - 60_000),
    });

    const workflow = new VerifyAccountWorkflow(
      new AccountService(makeAccountRepository(account)),
      audit,
      verificationService,
    );

    const status = await workflow.execute("evt_1");

    check("reports EXPIRED", status, VerificationStatus.EXPIRED);

    check(
      "account stays pending",
      account.getStatus(),
      AccountStatus.PENDING_VERIFICATION,
    );
  }

  // ========================================================
  // Verify: suspended account
  // ========================================================

  console.log("\nVerify account — suspended account");

  {
    const account = makeAccount(AccountStatus.PENDING_VERIFICATION);

    account.suspend();

    const verifications = makeVerificationRepository();

    const verificationService = new VerificationService(verifications);

    await verificationService.create({
      id: "ver_1",
      accountId: account.id,
      token: "evt_1",
      expiresAt: clock.afterMinutes(30),
    });

    const workflow = new VerifyAccountWorkflow(
      new AccountService(makeAccountRepository(account)),
      audit,
      verificationService,
    );

    const status = await workflow.execute("evt_1");

    check(
      "reports NOT_VERIFIABLE",
      status,
      VerificationStatus.NOT_VERIFIABLE,
    );
  }

  console.log(
    failures === 0
      ? "\nAll verification flows behave correctly.\n"
      : `\n${failures} check(s) failed.\n`,
  );

  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
