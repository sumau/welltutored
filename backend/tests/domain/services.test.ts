import assert from "node:assert/strict";
import test from "node:test";
import { hasEnded, serviceDatesProblem } from "../../src/domain/services";

const now = new Date("2026-07-14T12:00:00Z");

test("an undated Service never ends", () => {
  assert.equal(hasEnded({ startsAt: null, endsAt: null }, now), false);
});

test("a run is current until its end, and a one-off ends at its start", () => {
  const run = {
    startsAt: new Date("2026-07-13T17:00:00Z"),
    endsAt: new Date("2026-07-20T17:00:00Z"),
  };
  assert.equal(hasEnded(run, now), false);

  const oneOff = { startsAt: new Date("2026-07-14T11:00:00Z"), endsAt: null };
  assert.equal(hasEnded(oneOff, now), true);
});

test("an end needs a start, and may equal it but not come before it", () => {
  const startsAt = new Date("2026-07-14T17:00:00Z");
  assert.equal(serviceDatesProblem({ startsAt: null, endsAt: null }), null);
  assert.equal(serviceDatesProblem({ startsAt, endsAt: null }), null);
  assert.equal(serviceDatesProblem({ startsAt, endsAt: startsAt }), null);
  assert.notEqual(serviceDatesProblem({ startsAt: null, endsAt: startsAt }), null);
  assert.notEqual(
    serviceDatesProblem({ startsAt, endsAt: new Date("2026-07-14T16:59:00Z") }),
    null,
  );
});
