import assert from "node:assert/strict";
import { test } from "node:test";

const { localDateTimeToIso } = await import("../app/workspace/lib/dates.ts");
const { calendarRequestSchema, promiseCreateSchema } = await import("../app/api/workspace/validation.ts");

test("local date inputs are converted to valid API timestamps", () => {
  const start = localDateTimeToIso("2026-12-10T09:30");
  const end = localDateTimeToIso("2026-12-10T10:30");
  assert.equal(calendarRequestSchema.safeParse({ title: "Focus", startAt: start, endAt: end }).success, true);
  assert.equal(promiseCreateSchema.safeParse({ title: "Commitment", dueAt: start }).success, true);
  assert.equal(new Date(start).getHours(), 9);
});

test("invalid local date inputs produce a clear error", () => {
  assert.throws(() => localDateTimeToIso(""), /valid date and time/);
  assert.throws(() => localDateTimeToIso("not a date"), /valid date and time/);
});
