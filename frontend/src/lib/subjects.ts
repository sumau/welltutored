import { useListSubjects, getListSubjectsQueryKey } from "@/client";

export const MAX_TUTOR_SUBJECTS = 3;

/** Every subject on the site's list. It only changes with a deploy, so it's fetched once. */
export function useSubjects(): string[] {
  const { data } = useListSubjects({
    query: { queryKey: getListSubjectsQueryKey(), staleTime: Infinity },
  });
  return data ?? [];
}

/** A Tutor's subjects on one line, in her order: "Science, Biology & Arabic". */
export function subjectsLine(subjects: string[]): string {
  if (subjects.length < 2) return subjects[0] ?? "";
  return `${subjects.slice(0, -1).join(", ")} & ${subjects[subjects.length - 1]}`;
}

/**
 * Her subjects after choosing one at a position, or null to clear it. Choosing
 * one she already has swaps the two, so she can put another first; the gap a
 * cleared one leaves closes up.
 */
export function chooseSubject(
  subjects: string[],
  position: number,
  choice: string | null,
): string[] {
  if (choice === null) return subjects.filter((_, index) => index !== position);
  const next = [...subjects];
  const existing = next.indexOf(choice);
  if (existing >= 0 && position < next.length) next[existing] = next[position];
  else if (existing >= 0) return subjects;
  next[position] = choice;
  return next;
}
