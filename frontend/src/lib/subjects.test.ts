import assert from "node:assert/strict";
import test from "node:test";
import { chooseSubject, subjectsLine } from "./subjects";

test("her subjects read as one line, in her order", () => {
  assert.equal(subjectsLine([]), "");
  assert.equal(subjectsLine(["Maths"]), "Maths");
  assert.equal(subjectsLine(["Physics", "Science"]), "Physics & Science");
  assert.equal(subjectsLine(["Science", "Biology", "Arabic"]), "Science, Biology & Arabic");
});

test("choosing a subject adds, replaces, swaps or clears it", () => {
  assert.deepEqual(chooseSubject([], 0, "Maths"), ["Maths"]);
  assert.deepEqual(chooseSubject(["Maths"], 1, "Physics"), ["Maths", "Physics"]);
  assert.deepEqual(chooseSubject(["Maths", "Physics"], 0, "Art"), ["Art", "Physics"]);
  assert.deepEqual(chooseSubject(["Maths", "Physics"], 0, "Physics"), ["Physics", "Maths"]);
  assert.deepEqual(chooseSubject(["Maths", "Physics"], 0, null), ["Physics"]);
  assert.deepEqual(chooseSubject(["Maths"], 1, "Maths"), ["Maths"]);
});
