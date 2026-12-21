import assert from "node:assert/strict";
import test from "node:test";
import { isCalendarDate, ukDate } from "../../src/domain/uk-time";

test("the UK day turns at UK midnight, an hour before UTC's in summer", () => {
  assert.equal(ukDate(new Date("2026-07-14T22:59:00Z")), "2026-07-14");
  assert.equal(ukDate(new Date("2026-07-14T23:00:00Z")), "2026-07-15");
  assert.equal(ukDate(new Date("2026-01-14T23:59:00Z")), "2026-01-14");
});

test("only a real YYYY-MM-DD day is a calendar date", () => {
  assert.equal(isCalendarDate("2028-02-29"), true);
  for (const value of ["2027-02-29", "2026-13-01", "2026-07-14T18:00", "14/07/2026", ""]) {
    assert.equal(isCalendarDate(value), false, value);
  }
});
