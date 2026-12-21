import assert from "node:assert/strict";
import test from "node:test";
import { hasEnded, serviceDatesProblem } from "../../src/domain/services";

const today = "2026-07-14";

test("an undated Service never ends", () => {
  assert.equal(hasEnded({ startsAt: null, endsAt: null }, today), false);
});

test("a run is current through its end day", () => {
  assert.equal(hasEnded({ startsAt: "2026-07-01", endsAt: "2026-07-14" }, today), false);
  assert.equal(hasEnded({ startsAt: "2026-07-01", endsAt: "2026-07-13" }, today), true);
});

test("a one-off is current on its day and ends the day after", () => {
  assert.equal(hasEnded({ startsAt: "2026-07-14", endsAt: null }, today), false);
  assert.equal(hasEnded({ startsAt: "2026-07-13", endsAt: null }, today), true);
});

test("an end needs a start, and may equal it but not come before it", () => {
  const startsAt = "2026-07-14";
  assert.equal(serviceDatesProblem({ startsAt: null, endsAt: null }), null);
  assert.equal(serviceDatesProblem({ startsAt, endsAt: null }), null);
  assert.equal(serviceDatesProblem({ startsAt, endsAt: startsAt }), null);
  assert.notEqual(serviceDatesProblem({ startsAt: null, endsAt: startsAt }), null);
  assert.notEqual(serviceDatesProblem({ startsAt, endsAt: "2026-07-13" }), null);
});
