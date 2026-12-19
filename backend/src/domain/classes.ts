// When a Class counts as upcoming, started or ended. A Class stays upcoming
// until it ends (its `endsAt`, or its start when it has none), so a running
// course still shows; booking closes once it starts.

type ClassTimes = { startsAt: Date; endsAt: Date | null };

/** The moment a Class moves to Past classes. */
export function classEndsAt({ startsAt, endsAt }: ClassTimes): Date {
  return endsAt ?? startsAt;
}

export function hasEnded(row: ClassTimes, now = new Date()): boolean {
  return classEndsAt(row).getTime() < now.getTime();
}

export function hasStarted(row: ClassTimes, now = new Date()): boolean {
  return row.startsAt.getTime() <= now.getTime();
}

/** An end, when given, must not be before the start. */
export function isValidClassSpan({ startsAt, endsAt }: ClassTimes): boolean {
  return endsAt == null || endsAt.getTime() >= startsAt.getTime();
}

/** How many ended Classes the What's on page shows. */
export const PAST_CLASSES_SHOWN = 6;
