// Services are dated by UK calendar day, whatever the visitor's or the
// server's time zone: a dated Service starts and ends on a `YYYY-MM-DD` day,
// with no time, and "today" is the day it is on the UK clock.

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const ukParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The UK calendar day of an instant, as `YYYY-MM-DD`. */
export function ukDate(instant: Date): string {
  const parts = Object.fromEntries(
    ukParts.formatToParts(instant).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** Whether the text is a real calendar day as `YYYY-MM-DD`. */
export function isCalendarDate(text: string): boolean {
  const match = DATE_PATTERN.exec(text);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}
