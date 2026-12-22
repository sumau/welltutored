import assert from "node:assert/strict";
import test from "node:test";
import { covers, subjectParam, subjectsOf } from "./subject-filter";

test("the address names a subject in lower case with hyphens", () => {
  assert.equal(subjectParam("Maths"), "maths");
  assert.equal(subjectParam("Computer Science"), "computer-science");
});

test("offers each subject once, alphabetically", () => {
  assert.deepEqual(
    subjectsOf([{ subjects: ["Physics", "Maths"] }, { subjects: ["Biology", "Maths"] }]),
    ["Biology", "Maths", "Physics"],
  );
});

test("matches the exact subject, and everything when none is chosen", () => {
  assert.equal(covers({ subjects: ["Further Maths"] }, "Maths"), false);
  assert.equal(covers({ subjects: ["Maths", "Physics"] }, "Physics"), true);
  assert.equal(covers({ subjects: [] }, null), true);
});
