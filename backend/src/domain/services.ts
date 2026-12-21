// When a Service counts as current, started or ended. An undated Service is
// ongoing and never ends. A dated one runs from its start day to its end day
// (its start day when it has no end), UK calendar days as `YYYY-MM-DD`. It is
// current until that last day is over, so a run still shows while under way;
// booking closes on its start day.

type ServiceDates = { startsAt: string | null; endsAt: string | null };

/** The short description is shown in full on cards, so it is capped. */
export const NOTE_MAX_LENGTH = 140;

/** How many ended Services What's on and a Tutor's profile show. */
export const PAST_SERVICES_SHOWN = 6;

/** A dated Service's last day; null for an undated one. */
export function serviceLastDay({ startsAt, endsAt }: ServiceDates): string | null {
  return endsAt ?? startsAt;
}

/** Whether its last day is before `today`, a UK `YYYY-MM-DD`. */
export function hasEnded(row: ServiceDates, today: string): boolean {
  const last = serviceLastDay(row);
  return last != null && last < today;
}

/**
 * Whether the dates make sense: an end needs a start and must not be before
 * it. Returns the problem, or null.
 */
export function serviceDatesProblem({ startsAt, endsAt }: ServiceDates): string | null {
  if (endsAt == null) return null;
  if (startsAt == null) return "Give a start date before an end date.";
  if (endsAt < startsAt) return "The end can't be before the start.";
  return null;
}
