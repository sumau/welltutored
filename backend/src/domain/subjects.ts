// The only list of subjects. `GET /subjects`, the Workspace editors and every
// check read from here; the docs never list or count them. A Tutor's and a
// Service's subjects are stored as text, so adding one here needs no schema
// push. Keep it alphabetical: it is shown in this order.

export const SUBJECTS = [
  "Arabic",
  "Art",
  "Biology",
  "Business",
  "Chemistry",
  "Classical Arabic",
  "Computer Science",
  "Economics",
  "English",
  "French",
  "Further Maths",
  "Geography",
  "History",
  "Law",
  "Maths",
  "Physics",
  "Politics",
  "Psychology",
  "Religious Studies",
  "Science",
  "Sociology",
  "Spanish",
] as const;

export type Subject = (typeof SUBJECTS)[number];

export const MAX_TUTOR_SUBJECTS = 3;

const listed = new Set<string>(SUBJECTS);

export function isSubject(value: string): value is Subject {
  return listed.has(value);
}

/** What's wrong with a Tutor's subjects, or null. None is fine: a draft can have none. */
export function tutorSubjectsProblem(subjects: string[]): string | null {
  if (!subjects.every(isSubject)) return "Choose subjects from the list.";
  if (new Set(subjects).size !== subjects.length) return "Choose each subject once.";
  if (subjects.length > MAX_TUTOR_SUBJECTS) {
    return `Choose up to ${MAX_TUTOR_SUBJECTS} subjects.`;
  }
  return null;
}
