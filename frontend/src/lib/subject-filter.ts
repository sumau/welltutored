import { useLocation, useSearch } from "wouter";

/** A Tutor, or a Service on What's on: anything with a list of subjects. */
type HasSubjects = { subjects: string[] };

/** A subject as the page address names it: "Computer Science" is "computer-science". */
export function subjectParam(subject: string) {
  return subject.toLowerCase().replaceAll(" ", "-");
}

/** Every subject these items cover, once each, alphabetically. */
export function subjectsOf(items: readonly HasSubjects[]) {
  return [...new Set(items.flatMap((item) => item.subjects))].sort((a, b) => a.localeCompare(b));
}

/** Whether an item covers exactly this subject. With none chosen, everything matches. */
export function covers(item: HasSubjects, subject: string | null) {
  return subject === null || item.subjects.includes(subject);
}

/**
 * The subject filter over a page's items. The choice lives in the address
 * (`?subject=maths`), so it survives a reload, a shared link and going back.
 * An address naming a subject none of the items covers filters nothing.
 */
export function useSubjectFilter<T extends HasSubjects>(items: readonly T[]) {
  const [location, navigate] = useLocation();
  const search = useSearch();
  const offered = subjectsOf(items);
  const param = new URLSearchParams(search).get("subject")?.toLowerCase();
  const subject = offered.find((name) => subjectParam(name) === param) ?? null;

  const chooseSubject = (choice: string | null) => {
    const params = new URLSearchParams(search);
    if (choice === null) params.delete("subject");
    else params.set("subject", subjectParam(choice));
    const query = params.toString();
    // Replaced, not pushed, so Back leaves the page rather than undoing choices.
    navigate(query ? `${location}?${query}` : location, { replace: true });
  };

  return {
    offered,
    subject,
    chooseSubject,
    matching: items.filter((item) => covers(item, subject)),
  };
}
