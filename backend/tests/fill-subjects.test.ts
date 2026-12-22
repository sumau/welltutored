import assert from "node:assert/strict";
import test from "node:test";
import { tutorSubjectsProblem } from "../src/domain/subjects";
import { serviceSubjectToSet, subjectsToFill, TUTOR_SUBJECTS } from "../src/fill-subjects";

test("every old text becomes one to three subjects from the list", () => {
  for (const [text, subjects] of Object.entries(TUTOR_SUBJECTS)) {
    assert.equal(tutorSubjectsProblem(subjects), null, text);
    assert.ok(subjects.length >= 1, text);
  }
});

test("a Tutor's subjects are filled once, and unknown text is reported", () => {
  assert.deepEqual(subjectsToFill({ subject: " Physics &  Science ", subjects: [] }), ["Physics", "Science"]);
  assert.equal(subjectsToFill({ subject: "Physics & Science", subjects: ["Maths"] }), null);
  assert.equal(subjectsToFill({ subject: "", subjects: [] }), null);
  assert.equal(subjectsToFill({ subject: null, subjects: [] }), null);
  assert.equal(subjectsToFill({ subject: "Study skills", subjects: [] }), undefined);
});

test("a Service's subject moves onto the list, and unknown text is reported", () => {
  assert.equal(serviceSubjectToSet("Combined Science: Physics"), "Physics");
  assert.equal(serviceSubjectToSet("Maths "), "Maths");
  assert.equal(serviceSubjectToSet("Maths"), null);
  assert.equal(serviceSubjectToSet(null), null);
  assert.equal(serviceSubjectToSet("Study skills"), undefined);
});
