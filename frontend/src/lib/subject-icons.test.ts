import assert from "node:assert/strict";
import test from "node:test";
import { Atom, Calculator, Languages, Microscope } from "lucide-react";
import { SUBJECTS } from "../../../backend/src/domain/subjects";
import { subjectIcons } from "./subject-icons";

test("every subject on the list has an icon", () => {
  assert.deepEqual(SUBJECTS.filter((subject) => subjectIcons([subject]).length !== 1), []);
});

test("her icons follow her order", () => {
  assert.deepEqual(subjectIcons(["Physics", "Science"]), [Atom, Microscope]);
  assert.deepEqual(subjectIcons(["Science", "Physics"]), [Microscope, Atom]);
});

test("subjects that share an icon show it once", () => {
  assert.deepEqual(subjectIcons(["Maths", "Further Maths"]), [Calculator]);
  assert.deepEqual(subjectIcons(["Arabic", "Physics", "French"]), [Languages, Atom]);
});
