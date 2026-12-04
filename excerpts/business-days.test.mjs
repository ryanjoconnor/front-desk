// Tests from Front Desk's suite. Every expected time is written in UTC on
// purpose: the point is that New York's offset changes in November and the
// code has to follow it.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  US_HOLIDAYS, addBusinessDays, etLabel, inSendWindow, isBusinessDay, msAtEt, nextSendTime,
} from "./business-days.mjs";

const Z = (s) => Date.parse(s);
const iso = (ms) => new Date(ms).toISOString();

test("US_HOLIDAYS: sorted, and covers 2026 and 2027", () => {
  // GUARDS: the list running out in silence. With no holidays listed, a
  // follow-up goes out on Thanksgiving and nobody is told why. Production
  // checks this against today's date and fails six months before the end;
  // here it checks the fixed range, so the published tests stay green.
  assert.deepEqual([...US_HOLIDAYS].sort(), US_HOLIDAYS, "sorted, one per line");
  assert.ok(US_HOLIDAYS.some((d) => d.startsWith("2026-")) && US_HOLIDAYS.some((d) => d.startsWith("2027-12")));
});

test("addBusinessDays: keeps the New York clock time and skips weekends and holidays", () => {
  // GUARDS: a fixed UTC offset (wrong half the year) and a calendar that
  // counts Saturday. Friday 17:00 ET plus two business days is Tuesday 17:00.
  assert.equal(iso(addBusinessDays(Z("2026-10-16T21:00:00Z"), 2)), "2026-10-20T21:00:00.000Z");
  // A Saturday counts from Monday 08:30, so it is due Wednesday 08:30.
  assert.equal(iso(addBusinessDays(Z("2026-10-17T16:00:00Z"), 2)), "2026-10-21T12:30:00.000Z");
  // Thanksgiving and the Friday after are skipped; this one is in EST.
  assert.equal(iso(addBusinessDays(Z("2026-11-25T20:00:00Z"), 2)), "2026-12-01T20:00:00.000Z");
  // Backwards too (how far back an old reply may be picked up).
  assert.equal(iso(addBusinessDays(Z("2026-10-20T21:00:00Z"), -2)), "2026-10-16T21:00:00.000Z");
  assert.equal(isBusinessDay(Z("2026-11-26T17:00:00Z")), false, "Thanksgiving");
  assert.equal(isBusinessDay(Z("2026-10-15T17:00:00Z")), true);
  assert.equal(iso(msAtEt("2026-10-15", 8, 30)), "2026-10-15T12:30:00.000Z", "08:30 EDT is 12:30 UTC");
  assert.equal(iso(msAtEt("2026-12-01", 8, 30)), "2026-12-01T13:30:00.000Z", "08:30 EST is 13:30 UTC");
});

test("inSendWindow and nextSendTime: 08:30 to 17:30 ET on business days", () => {
  // GUARDS: the 08:50 run being refused (a window starting at 09:00) and a
  // follow-up going out on a Saturday or at 22:00.
  assert.equal(inSendWindow(Z("2026-10-15T12:50:00Z")), true, "08:50 ET");
  assert.equal(inSendWindow(Z("2026-10-15T12:29:00Z")), false, "08:29 ET");
  assert.equal(inSendWindow(Z("2026-10-15T21:35:00Z")), false, "17:35 ET");
  assert.equal(inSendWindow(Z("2026-10-17T16:00:00Z")), false, "Saturday");
  assert.equal(inSendWindow(Z("2026-11-26T17:00:00Z")), false, "Thanksgiving");
  assert.equal(iso(nextSendTime(Z("2026-10-16T22:00:00Z"))), "2026-10-19T12:30:00.000Z", "Friday evening waits for Monday");
  assert.equal(iso(nextSendTime(Z("2026-10-15T11:00:00Z"))), "2026-10-15T12:30:00.000Z", "early morning waits for 08:30");
  assert.equal(nextSendTime(Z("2026-10-15T15:00:00Z")), Z("2026-10-15T15:00:00Z"), "inside the window: now");
  assert.equal(etLabel(Z("2026-10-16T21:00:00Z")), "Fri Oct 16, 17:00 ET");
});
