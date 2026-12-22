// A one-off for #218: gives every Tutor and saved draft their `subjects`, from
// the old free text, and moves Services onto the list. Deleted with the old
// column. Prints what it would do; `--apply` does it, all or nothing. Text it
// doesn't know stops it before anything is written. Safe to run again: it
// leaves alone anything that already has subjects from the list.

import { pathToFileURL } from "node:url";
import { eq } from "drizzle-orm";
import { isSubject, type Subject } from "./domain/subjects";
import { servicesTable, tutorProfileDraftsTable, tutorsTable } from "./models";

export const TUTOR_SUBJECTS: Record<string, Subject[]> = {
  "Sciences/ Biology/ Classical Arabic": ["Science", "Biology", "Classical Arabic"],
  "Maths and Further Maths": ["Maths", "Further Maths"],
  "Biology and Chemistry- KS3 and GCSE": ["Biology", "Chemistry"],
  "Physics & Science": ["Physics", "Science"],
  // The sample content, so the script can be rehearsed locally.
  "English Literature & essay writing": ["English"],
  "Mathematics & Chemistry": ["Maths", "Chemistry"],
  "Biology & Psychology": ["Biology", "Psychology"],
  "History & Politics": ["History", "Politics"],
  Physics: ["Physics"],
};

export const SERVICE_SUBJECTS: Record<string, Subject> = {
  "Combined Science: Physics": "Physics",
  // The sample content.
  "English Literature": "English",
  Mathematics: "Maths",
};

const tidy = (text: string | null) => (text ?? "").trim().replace(/\s+/g, " ");

/** Her subjects from the old text: null when there's nothing to fill, undefined when the text is unknown. */
export function subjectsToFill(row: { subject: string | null; subjects: string[] }) {
  const text = tidy(row.subject);
  return row.subjects.length > 0 || !text ? null : TUTOR_SUBJECTS[text];
}

/** A Service's subject from the list: null when there's nothing to change, undefined when it's unknown. */
export function serviceSubjectToSet(subject: string | null) {
  const text = tidy(subject);
  return !text || isSubject(subject!) ? null : isSubject(text) ? text : SERVICE_SUBJECTS[text];
}

async function main() {
  const apply = process.argv.includes("--apply");
  const { db, pool } = await import("./core/db");
  try {
    await db.transaction(async (tx) => {
      const unknown: string[] = [];
      let changes = 0;
      const report = (what: string, from: string | null, to: string[] | string | null | undefined) => {
        if (to === undefined) unknown.push(`${what}: "${from}"`);
        else if (to !== null) {
          changes += 1;
          console.log(`${what}: "${from}" -> ${[to].flat().join(", ")}`);
        }
      };

      for (const row of await tx.select().from(tutorsTable)) {
        const subjects = subjectsToFill(row);
        report(`Tutor ${row.id} (${row.name})`, row.subject, subjects);
        if (subjects) await tx.update(tutorsTable).set({ subjects }).where(eq(tutorsTable.id, row.id));
      }
      for (const row of await tx.select().from(tutorProfileDraftsTable)) {
        const subjects = subjectsToFill(row);
        report(`Draft of Tutor ${row.tutorId} (${row.name})`, row.subject, subjects);
        if (subjects) {
          await tx
            .update(tutorProfileDraftsTable)
            .set({ subjects })
            .where(eq(tutorProfileDraftsTable.id, row.id));
        }
      }
      for (const row of await tx.select().from(servicesTable)) {
        const subject = serviceSubjectToSet(row.subject);
        report(`Service ${row.id} (${row.title ?? row.way})`, row.subject, subject);
        if (subject) await tx.update(servicesTable).set({ subject }).where(eq(servicesTable.id, row.id));
      }

      if (unknown.length > 0) {
        throw new Error(`Nothing was changed. Add these to backend/src/fill-subjects.ts first:\n${unknown.join("\n")}`);
      }
      if (changes === 0) console.log("Nothing to change.");
      else if (apply) console.log(`Applying ${changes} changes.`);
      else {
        console.log(`${changes} changes to make. Nothing was changed: run again with --apply.`);
        tx.rollback();
      }
    });
    if (apply) console.log("Done.");
  } catch (error) {
    const { TransactionRollbackError } = await import("drizzle-orm");
    if (!(error instanceof TransactionRollbackError)) {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    }
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
