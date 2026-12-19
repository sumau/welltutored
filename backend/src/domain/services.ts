// When a Service counts as current, started or ended. An undated Service is
// ongoing and never ends. A dated one is current until it ends (its `endsAt`,
// or its start when it has none), so a run still shows while under way;
// booking closes once it starts.

type ServiceTimes = { startsAt: Date | null; endsAt: Date | null };

/** The short description is shown in full on cards, so it is capped. */
export const NOTE_MAX_LENGTH = 140;

/** How many ended Services What's on and a Tutor's profile show. */
export const PAST_SERVICES_SHOWN = 6;

/** The moment a dated Service moves to Past; null for an undated one. */
export function serviceEndsAt({ startsAt, endsAt }: ServiceTimes): Date | null {
  return endsAt ?? startsAt;
}

export function hasEnded(row: ServiceTimes, now = new Date()): boolean {
  const end = serviceEndsAt(row);
  return end != null && end.getTime() < now.getTime();
}

/**
 * Whether the dates make sense: an end needs a start and must not be before
 * it. Returns the problem, or null.
 */
export function serviceDatesProblem({ startsAt, endsAt }: ServiceTimes): string | null {
  if (endsAt == null) return null;
  if (startsAt == null) return "Give a start date before an end date.";
  if (endsAt.getTime() < startsAt.getTime()) return "The end can't be before the start.";
  return null;
}
