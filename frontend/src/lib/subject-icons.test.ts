import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { subjectIcon } from "./subject-icons";

// Read from the Python source, so that a subject added there fails here until it
// has an icon.
function backendSubjects(): string[] {
  const source = readFileSync(
    new URL("../../../backend/app/domain/subjects.py", import.meta.url),
    "utf8",
  );
  const list = source.match(/^SUBJECTS = \(\n(.*?)^\)/ms)?.[1] ?? "";
  return [...list.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
}

test("every subject on the list has an icon", () => {
  const subjects = backendSubjects();
  assert.ok(subjects.includes("Maths"));
  assert.deepEqual(
    subjects.filter((subject) => !subjectIcon(subject)),
    [],
  );
});

test("a subject off the list has none", () => {
  assert.equal(subjectIcon("Alchemy"), undefined);
});
