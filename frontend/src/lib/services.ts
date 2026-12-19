import type {
  ServiceIntake,
  ServicePriceUnit,
  WayToLearn,
  WayToLearnInfo,
  WorkspaceService,
  WorkspaceServiceInput,
} from "@/client";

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
    service.title?.trim() ||
    ways?.find((info) => info.way === service.way)?.plural ||
    service.way
  );
}

/** The current time on the UK clock, as `YYYY-MM-DDTHH:mm`. */
export function ukNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/**
 * Where a Service stands in the Workspace list: "Took place" once ended,
 * "Under way" once a run has started, otherwise its own Intake.
 */
export function serviceStatus(
  service: Pick<WorkspaceService, "ended" | "startsAt" | "intake">,
  now = ukNow(),
): { label: string; muted: boolean } {
  if (service.ended) return { label: "Took place", muted: true };
  if (service.startsAt && service.startsAt <= now) {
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
const wholeOrNull = (value: string) =>
  value.trim() === "" ? null : Number(value);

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
