import assert from "node:assert/strict";
import test from "node:test";
import { fromUkLocal, toUkLocal } from "../../src/domain/uk-time";

test("a summer UK time is an hour ahead of UTC, a winter one is not", () => {
  assert.equal(fromUkLocal("2026-07-14T18:00")?.toISOString(), "2026-07-14T17:00:00.000Z");
  assert.equal(fromUkLocal("2026-01-14T18:00")?.toISOString(), "2026-01-14T18:00:00.000Z");
});

test("UK clock times round-trip on both sides of a clock change", () => {
  for (const local of ["2026-03-28T09:30", "2026-03-29T09:30", "2026-10-24T23:15", "2026-10-25T23:15"]) {
    const instant = fromUkLocal(local);
    assert(instant);
    assert.equal(toUkLocal(instant), local);
  }
});

test("a time the clocks skip reads an hour later; a repeated one reads as the first", () => {
  assert.equal(fromUkLocal("2026-03-29T01:30")?.toISOString(), "2026-03-29T01:30:00.000Z");
  assert.equal(fromUkLocal("2026-10-25T01:30")?.toISOString(), "2026-10-25T00:30:00.000Z");
});

test("text that isn't a real UK clock time is rejected", () => {
  for (const value of ["2026-02-30T10:00", "2026-07-14T24:00", "2026-07-14 18:00", "2026-07-14T18:00Z", ""]) {
    assert.equal(fromUkLocal(value), null, value);
  }
});
