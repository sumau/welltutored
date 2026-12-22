import assert from "node:assert/strict";
import test from "node:test";
import { SUBJECTS } from "../../../backend/src/domain/subjects";
import { subjectIcon } from "./subject-icons";

test("every subject on the list has an icon", () => {
  assert.deepEqual(SUBJECTS.filter((subject) => !subjectIcon(subject)), []);
});

test("a subject off the list has none", () => {
  assert.equal(subjectIcon("Alchemy"), undefined);
});
