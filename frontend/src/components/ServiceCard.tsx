import type * as React from "react";
import { Link } from "wouter";
import type { Service, ServiceIntake, WayToLearnInfo } from "@/client";
import { DiscArrow } from "@/components/DiscArrow";
import { intakePillClasses, intakePillDotClasses } from "@/lib/intake";
import {
  formatMaxStudents,
  formatServicePrice,
  formatShape,
  formatWhen,
  isBookable,
  levelAndSubject,
  publicServiceState,
  publicServiceStateLabels,
  serviceEnquiryHref,
  serviceTitle,
  calendarDay,
  wayLabel,
} from "@/lib/services";

export type ServiceCardTutor = {
  name: string;
  slug: string;
  tint: string;
  intake: ServiceIntake;
};

// A Service as a small tile, used on What's on, the Tutor's profile and the
// enquiry page. The
// Tutor's tint is only a strip along the top, so a Service never reads as a
// person.
//
// While it can be booked the whole tile opens the enquiry page with the
// Service chosen, and a disc arrow in the corner says so. Once it has started
// or ended, or when it or its Tutor is full, it isn't a link and has no arrow.
// On the enquiry page it is never one, since the page is already that enquiry.
export function ServiceCard({
  service,
  tutor,
  ways,
  showTutor = true,
  availability,
  link = true,
}: {
  service: Service;
  tutor: ServiceCardTutor;
  ways: readonly WayToLearnInfo[] | undefined;
  // The profile leaves out the Tutor's name, since the page is theirs.
  showTutor?: boolean;
  // The Tutor's Availability, in place of "Times to suit you" on an undated
  // tile.
  availability?: string;
  // False on the enquiry page, which the tile would only link back to.
  link?: boolean;
}) {
  const state = publicServiceState(service, tutor.intake);
  const opensEnquiry = isBookable(state) && link;
  // Once it has started or ended it is grey, with a grey dot: it can no
  // longer be booked.
  const grey = state === "took-place" || state === "under-way";
  const pillTone = grey ? "accepting" : state === "full" ? "full" : state;
  const tint = grey ? "#D9D8E0" : tutor.tint;
  // Once it has taken place the leaf names the year too, so an old date
  // can't pass for one coming up. Upcoming dates need none.
  const pastYear = state === "took-place";

  const title = serviceTitle(service, ways);
  // An untitled Service's title is already the Way to learn's name, so on
  // the profile (no Tutor to name) the Way isn't repeated.
  const way = wayLabel(service.way, ways);
  const wayLine = showTutor ? `${way} with ${tutor.name}` : service.title?.trim() ? way : "";
  const start = service.startsAt ? calendarDay(service.startsAt) : null;
  // The leaf already gives the date, so the line says only the rest.
  const when = start
    ? service.endsAt
      ? formatWhen(service)
      : [start.weekdayLong, formatWhen(service)].filter(Boolean).join(", ")
    : availability || "Times to suit you";
  // The no-break space keeps a wrapped line from starting with a dot.
  const facts = [
    levelAndSubject(service),
    formatShape(service),
    formatMaxStudents(service),
    formatServicePrice(service),
  ]
    .filter(Boolean)
    .join("\u00a0· ");

  const body = (
    <>
      <span
        className="absolute inset-x-0 top-0 h-[8px] rounded-t-[3px]"
        style={{ backgroundColor: tint }}
        aria-hidden="true"
      />
      {/* On a narrow tile the pill drops below the leaf rather than spill out. */}
      <div className="flex flex-wrap items-start gap-[6px] pt-[6px]">
        {start && (
          <time
            dateTime={service.startsAt ?? undefined}
            className={`shrink-0 flex flex-col items-center ${pastYear ? "w-[64px] lg:w-[68px]" : "w-[40px] lg:w-[44px]"} rounded-[3px] overflow-hidden border border-foreground/20 bg-card leading-none`}
            data-testid="service-card-date"
          >
            <span
              className="w-full py-[3px] text-center text-[11px] font-semibold uppercase tracking-[0.06em]"
              style={{ backgroundColor: tint }}
            >
              {start.month}
              {pastYear && <span data-testid="service-card-year">{` ${start.year}`}</span>}
            </span>
            <span className="py-[4px] text-[18px] lg:text-[20px] font-semibold tracking-[-0.02em]">
              {start.day}
            </span>
          </time>
        )}
        <span
          className={`ml-auto inline-flex items-center gap-[6px] rounded-full h-[22px] px-[8px] text-[12px] font-semibold leading-none whitespace-nowrap ${intakePillClasses[pillTone]}`}
          data-testid="service-card-pill"
        >
          <span
            className={`w-[7px] h-[7px] rounded-full ${grey ? "bg-foreground/40" : intakePillDotClasses[pillTone]}`}
            aria-hidden="true"
          />
          {publicServiceStateLabels[state]}
        </span>
      </div>
      <div className="pt-[14px]">
        {wayLine && (
          <span className="block text-[13px] font-semibold leading-[1.3] text-foreground/80 mb-[2px]">
            {wayLine}
          </span>
        )}
        {/* Medium, not bold: on the public site only the Tutor's name is bold. */}
        <h3 className="m-0 font-medium tracking-[-0.02em] leading-[1.1] text-[20px] lg:text-[22px] [text-wrap:balance]">
          {title}
        </h3>
        {service.note && (
          <p className="m-0 mt-[8px] text-[14.5px] leading-[1.5] text-foreground/75">
            {service.note}
          </p>
        )}
      </div>
      {/* When and what it costs sit at the foot, level across a row,
          and stop short of the arrow. */}
      <div className={`mt-auto pt-[14px] ${opensEnquiry ? "pr-[38px]" : ""}`}>
        <span className="block text-[13.5px] leading-[1.35] text-foreground/85 [text-wrap:balance]">
          {when}
        </span>
        {facts && (
          <span className="block mt-[2px] text-[13.5px] leading-[1.35] font-semibold text-foreground [text-wrap:balance]">
            {facts}
          </span>
        )}
      </div>
      {opensEnquiry && <DiscArrow />}
    </>
  );

  const base =
    "note-card relative flex flex-col w-full p-[14px] lg:p-[16px] min-h-[180px] text-left text-foreground";
  const style = { "--tint": "hsl(var(--card))" } as React.CSSProperties;
  const testId = `service-card-${service.id}`;
  if (!opensEnquiry) {
    return (
      <article className={base} style={style} data-testid={testId}>
        {body}
      </article>
    );
  }
  return (
    <Link
      href={serviceEnquiryHref(tutor.slug, service.id)}
      className={base}
      style={style}
      data-testid={testId}
    >
      {body}
    </Link>
  );
}

// One to a row on phones, two from sm, three from lg: wide enough for the
// short description.
export const serviceCardGrid =
  "list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[14px] lg:gap-[18px]";
