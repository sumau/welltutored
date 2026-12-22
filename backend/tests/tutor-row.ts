import type { InsertTutor } from "../src/models";

/**
 * A complete published Tutor row, with any changes to it. Slugs and tints are
 * unique in the database, so each test gives its own.
 */
export function tutorRow(
  changes: Pick<InsertTutor, "slug" | "name" | "tint"> & Partial<InsertTutor>,
): InsertTutor {
  return {
    profileStatus: "published",
    initials: "ST",
    subjects: ["History"],
    university: "University of Bristol",
    qualification: "First-class BA (Hons), History",
    teachingPoints: [
      { title: "Clarity", body: "We make difficult sources easier to understand." },
    ],
    availability: "Weekday evenings after 4pm",
    ...changes,
  };
}
