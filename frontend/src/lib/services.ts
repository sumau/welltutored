import type {
  Service,
  ServiceIntake,
  ServicePriceUnit,
  WayToLearn,
  WayToLearnInfo,
  WorkspaceService,
  WorkspaceServiceInput,
} from "@/client";
import { subjectsLine } from "@/lib/subjects";

// A Service's own Intake, as the public site names it on its card. The
// Tutor's Intake has its own wording in intake.ts.
export const serviceIntakeLabels: Record<ServiceIntake, string> = {
  accepting: "Places available",
  limited: "Few places left",
  full: "Full",
};

// Cards show the short description in full, so it is capped; the API
// rejects a longer one too.
export const SHORT_DESCRIPTION_MAX = 140;

/** The Service's title, or its Way to learn's name when it has none. */
export function serviceTitle(
  service: Pick<WorkspaceService, "title" | "way">,
  ways: readonly Pick<WayToLearnInfo, "way" | "plural">[] | undefined,
) {
  return (
    service.title?.trim() || ways?.find((info) => info.way === service.way)?.plural || service.way
  );
}

/**
 * Today on the UK clock, as `YYYY-MM-DD`. A dated Service's start and end are
 * UK calendar days in the same form, with no time, so they compare as text.
 */
export function ukToday(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * Where a Service stands in the Workspace list: "Took place" once ended,
 * "Under way" from its start day, otherwise its own Intake.
 */
export function serviceStatus(
  service: Pick<WorkspaceService, "ended" | "startsAt" | "intake">,
  today = ukToday(),
): { label: string; muted: boolean } {
  if (service.ended) return { label: "Took place", muted: true };
  if (service.startsAt && service.startsAt <= today) {
    return { label: "Under way", muted: true };
  }
  return { label: serviceIntakeLabels[service.intake], muted: false };
}

// The editor's values: what the inputs hold, so numbers are strings and a
// blank field is "".
export type ServiceFormValues = {
  way: WayToLearn;
  title: string;
  note: string;
  description: string;
  subject: string;
  level: string;
  free: boolean;
  price: string;
  priceUnit: ServicePriceUnit;
  minutes: string;
  intake: ServiceIntake;
  maxStudents: string;
  dated: boolean;
  startsAt: string;
  endsAt: string;
  meetings: string;
  schedule: string;
};

/** A new Service: an undated One-to-one, 60 minutes, Places available. */
export function newServiceForm(): ServiceFormValues {
  return {
    way: "one-to-one",
    title: "",
    note: "",
    description: "",
    subject: "",
    level: "",
    free: false,
    price: "",
    priceUnit: "per-lesson",
    minutes: "60",
    intake: "accepting",
    maxStudents: "",
    dated: false,
    startsAt: "",
    endsAt: "",
    meetings: "",
    schedule: "",
  };
}

function pounds(pence: number) {
  return pence % 100 === 0 ? String(pence / 100) : (pence / 100).toFixed(2);
}

const text = (value: string | null) => value ?? "";
const count = (value: number | null) => (value == null ? "" : String(value));

export function serviceToForm(service: WorkspaceService): ServiceFormValues {
  return {
    way: service.way,
    title: text(service.title),
    note: text(service.note),
    description: text(service.description),
    subject: text(service.subject),
    level: text(service.level),
    free: service.pricePence === 0,
    price: service.pricePence ? pounds(service.pricePence) : "",
    priceUnit: service.priceUnit ?? "per-lesson",
    minutes: count(service.minutes),
    intake: service.intake,
    maxStudents: count(service.maxStudents),
    dated: service.startsAt != null,
    startsAt: text(service.startsAt),
    endsAt: text(service.endsAt),
    meetings: count(service.meetings),
    schedule: text(service.schedule),
  };
}

/**
 * A copy for a rerun: every field but the dates, with Places available, and
 * still on set dates if the original was, so only the new dates are needed.
 */
export function duplicateServiceForm(service: WorkspaceService): ServiceFormValues {
  return {
    ...serviceToForm(service),
    intake: "accepting",
    startsAt: "",
    endsAt: "",
  };
}

const blankToNull = (value: string) => value.trim() || null;
const wholeOrNull = (value: string) => (value.trim() === "" ? null : Number(value));

/**
 * The full body for a create or an update. Every field is sent, so clearing
 * one in the editor clears it on the server. Unticking "Runs on set dates"
 * clears the dates, meetings and schedule.
 */
export function formToServiceInput(values: ServiceFormValues): WorkspaceServiceInput {
  const pricePence = values.free
    ? 0
    : values.price.trim() === ""
      ? null
      : Math.round(Number(values.price) * 100);
  return {
    way: values.way,
    title: blankToNull(values.title),
    note: blankToNull(values.note),
    description: blankToNull(values.description),
    subject: blankToNull(values.subject),
    level: blankToNull(values.level),
    pricePence,
    priceUnit: pricePence ? values.priceUnit : null,
    minutes: wholeOrNull(values.minutes),
    intake: values.intake,
    maxStudents: wholeOrNull(values.maxStudents),
    startsAt: values.dated ? blankToNull(values.startsAt) : null,
    endsAt: values.dated ? blankToNull(values.endsAt) : null,
    meetings: values.dated ? wholeOrNull(values.meetings) : null,
    schedule: values.dated ? blankToNull(values.schedule) : null,
  };
}

// ---------------------------------------------------------------------------
// The public site: cards, the enquiry page's summary, and the pre-filled
// enquiry. Public Services carry their dates as UK calendar days,
// `YYYY-MM-DD`, shown as they are wherever the visitor is.

type PublicFields = Pick<
  Service,
  | "id"
  | "way"
  | "title"
  | "subject"
  | "level"
  | "pricePence"
  | "priceUnit"
  | "minutes"
  | "intake"
  | "maxStudents"
  | "startsAt"
  | "endsAt"
  | "meetings"
  | "schedule"
>;

/** "£45 per lesson", "£80 in total", "Free", or "Ask about price". */
export function formatServicePrice(service: Pick<Service, "pricePence" | "priceUnit">) {
  if (service.pricePence == null) return "Ask about price";
  if (service.pricePence === 0) return "Free";
  const unit =
    service.priceUnit === "per-lesson"
      ? " per lesson"
      : service.priceUnit === "total"
        ? " in total"
        : "";
  return `£${pounds(service.pricePence)}${unit}`;
}

/** "45 min", "1 hr", "1 hr 30 min". */
export function formatLength(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}

/** "Up to 6 students", "1 student", or "" when not set. */
export function formatMaxStudents(service: Pick<Service, "maxStudents">) {
  if (!service.maxStudents) return "";
  return service.maxStudents === 1 ? "1 student" : `Up to ${service.maxStudents} students`;
}

/** "4 × 90 min", "90 min", "4 × lessons", or "". */
export function formatShape(service: Pick<Service, "minutes" | "meetings">) {
  const length = service.minutes ? formatLength(service.minutes) : "";
  return service.meetings && service.meetings > 1
    ? `${service.meetings} × ${length || "lessons"}`
    : length;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** The parts of a `YYYY-MM-DD` calendar day. */
export function calendarDay(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  // The weekday of a calendar date doesn't depend on the time zone.
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return {
    year,
    day,
    weekday: WEEKDAYS[weekday],
    weekdayLong: WEEKDAYS_LONG[weekday],
    month: MONTHS[month - 1].slice(0, 3),
    monthLong: MONTHS[month - 1],
  };
}

/** "Tue 4 Mar", or "Tue 4" under a month heading. */
export function formatDay(date: string, withMonth = true) {
  const clock = calendarDay(date);
  return withMonth
    ? `${clock.weekday} ${clock.day} ${clock.month}`
    : `${clock.weekday} ${clock.day}`;
}

/** "March 2027", for What's on's month headings. */
export function formatMonth(date: string) {
  const clock = calendarDay(date);
  return `${clock.monthLong} ${clock.year}`;
}

/**
 * What follows the date: for a run, its schedule or "until Fri 4 Apr" (with
 * the year, "until Fri 8 Jan 2027", when it ends in a later year than it
 * starts); for a one-off, its schedule, such as "18:00–19:30", or nothing.
 */
export function formatWhen(service: Pick<Service, "startsAt" | "endsAt" | "schedule">) {
  if (!service.startsAt) return "";
  if (service.schedule) return service.schedule;
  if (!service.endsAt) return "";
  const endYear = calendarDay(service.endsAt).year;
  const year = endYear === calendarDay(service.startsAt).year ? "" : ` ${endYear}`;
  return `until ${formatDay(service.endsAt)}${year}`;
}

export type PublicServiceState = "took-place" | "under-way" | "full" | ServiceIntake;

/**
 * What a public card's pill says, first match wins: "Took place" once ended,
 * "Under way" from its start day, "Full" when the Service or its Tutor is full,
 * otherwise the Service's own Intake. Only the last two can be booked.
 */
export function publicServiceState(
  service: Pick<Service, "startsAt" | "endsAt" | "intake">,
  tutorIntake: ServiceIntake,
  today = ukToday(),
): PublicServiceState {
  if (service.startsAt) {
    if ((service.endsAt ?? service.startsAt) < today) return "took-place";
    if (service.startsAt <= today) return "under-way";
  }
  if (service.intake === "full" || tutorIntake === "full") return "full";
  return service.intake;
}

export const publicServiceStateLabels: Record<PublicServiceState, string> = {
  "took-place": "Took place",
  "under-way": "Under way",
  ...serviceIntakeLabels,
};

export function isBookable(state: PublicServiceState) {
  return state === "accepting" || state === "limited";
}

export function serviceEnquiryHref(tutorSlug: string, serviceId: number) {
  return `/enquire?tutor=${encodeURIComponent(tutorSlug)}&service=${serviceId}`;
}

type WayNames = readonly Pick<WayToLearnInfo, "way" | "label" | "plural">[] | undefined;

function wayInfo(way: WayToLearn, ways: WayNames) {
  const info = ways?.find((entry) => entry.way === way);
  return { label: info?.label ?? way, plural: info?.plural ?? way };
}

export function wayLabel(way: WayToLearn, ways: WayNames) {
  return wayInfo(way, ways).label;
}

/**
 * The enquiry's subject when a Service is given: "<level> <subject>", with all
 * her subjects when the Service has none of its own. Its title (or Way to
 * learn's name) stands in if every part is blank, so it's never empty.
 */
export function serviceEnquirySubject(
  service: PublicFields,
  tutorSubjects: string[],
  ways: WayNames,
) {
  return (
    levelAndSubject({
      level: service.level,
      subject: service.subject?.trim() || subjectsLine(tutorSubjects),
    }) || serviceTitle(service, ways)
  );
}

/** "GCSE Maths", or whichever of the two is filled in, or "". */
export function levelAndSubject(service: Pick<Service, "level" | "subject">) {
  return [service.level?.trim(), service.subject?.trim()].filter(Boolean).join(" ");
}

/** The message the enquiry starts with: the Service's title and dates. */
export function serviceEnquiryMessage(service: PublicFields, firstName: string, ways: WayNames) {
  const { label, plural } = wayInfo(service.way, ways);
  const title = service.title?.trim();
  const what = title ? `"${title}" (${label.toLowerCase()})` : plural.toLowerCase();
  if (!service.startsAt) {
    return `Hi ${firstName},\nI'd like to find out more about ${title ? what : `${what} with you`}.`;
  }
  const day = calendarDay(service.startsAt);
  const date = `${day.weekdayLong} ${day.day} ${day.monthLong}`;
  const when = service.endsAt ? `starting ${date}` : `on ${date}`;
  return `Hi ${firstName},\nI'd like to book a place on ${what} ${when}.`;
}

/**
 * A Service as one option under "How would you like to learn?": its Way to
 * learn, then its title (or "<level> <subject>" when it has none), then the
 * date when it has one, so a booking shows as one before it's chosen:
 * "Workshop · Essay writing · Sat 7 Mar", "One-to-one · A level English".
 */
export function serviceOptionLabel(service: PublicFields, ways: WayNames) {
  const what = service.title?.trim() || levelAndSubject(service);
  const when = service.startsAt
    ? `${service.endsAt ? "From " : ""}${formatDay(service.startsAt)}`
    : "";
  return [wayLabel(service.way, ways), what, when].filter(Boolean).join(" · ");
}

/** Paragraphs of a long description, split on blank lines. Unused while the
 * long description is hidden; kept for when it comes back. */
export function descriptionParagraphs(text: string) {
  return text
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean);
}
