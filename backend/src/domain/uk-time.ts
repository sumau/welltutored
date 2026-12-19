// Services' dates are entered and shown in UK time, whatever the visitor's or the
// server's time zone. The Workspace sends and receives UK clock times as
// `YYYY-MM-DDTHH:mm`; the database stores the instant.

const UK_TIME_ZONE = "Europe/London";
const LOCAL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

const ukParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: UK_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** The UK clock time of an instant, as `YYYY-MM-DDTHH:mm`. */
export function toUkLocal(instant: Date): string {
  const parts = Object.fromEntries(
    ukParts.formatToParts(instant).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/**
 * The instant a UK clock time names, or null when the text isn't a valid
 * `YYYY-MM-DDTHH:mm`. A time the clocks skip in March reads an hour later; a
 * time they repeat in October reads as the first of the two.
 */
export function fromUkLocal(local: string): Date | null {
  const match = LOCAL_PATTERN.exec(local);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(asUtc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }

  // The UK is at UTC or one hour ahead. Try the earlier instant first, so a
  // repeated October time reads as the first.
  for (const offsetHours of [1, 0]) {
    const candidate = new Date(asUtc - offsetHours * 3_600_000);
    if (toUkLocal(candidate) === local) return candidate;
  }
  return new Date(asUtc);
}
