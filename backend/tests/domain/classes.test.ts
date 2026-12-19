import assert from "node:assert/strict";
import test from "node:test";
import { hasEnded, hasStarted, isValidClassSpan } from "../../src/domain/classes";

test("a Class is upcoming until it ends, and bookable until it starts", () => {
  const now = new Date("2026-07-14T12:00:00Z");
  const course = {
    startsAt: new Date("2026-07-13T17:00:00Z"),
    endsAt: new Date("2026-07-20T17:00:00Z"),
  };
  assert.equal(hasStarted(course, now), true);
  assert.equal(hasEnded(course, now), false);

  const workshop = { startsAt: new Date("2026-07-14T11:00:00Z"), endsAt: null };
  assert.equal(hasEnded(workshop, now), true);
});

test("an end may equal the start but not come before it", () => {
  const startsAt = new Date("2026-07-14T17:00:00Z");
  assert.equal(isValidClassSpan({ startsAt, endsAt: null }), true);
  assert.equal(isValidClassSpan({ startsAt, endsAt: startsAt }), true);
  assert.equal(isValidClassSpan({ startsAt, endsAt: new Date("2026-07-14T16:59:00Z") }), false);
});
