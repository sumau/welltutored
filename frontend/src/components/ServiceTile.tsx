import * as React from "react";
import { Link } from "wouter";
import { BookOpenCheck, ClipboardPen, Presentation, User, Users, UsersRound, type LucideIcon } from "lucide-react";
import type { Service, WayToLearn, WayToLearnInfo } from "@/client";
import type { ServiceCardTutor } from "@/components/ServiceCard";
import { intakePillClasses, intakePillDotClasses } from "@/lib/intake";
import {
  formatServicePrice,
  formatShape,
  formatWhen,
  isBookable,
  publicServiceState,
  publicServiceStateLabels,
  serviceEnquiryHref,
  serviceTitle,
  ukClock,
  wayLabel,
} from "@/lib/services";

// One line icon per way to learn, in the same hand as the tutors' icons on
// Home.
const wayIcons: Record<WayToLearn, LucideIcon> = {
  "one-to-one": User,
  pair: UsersRound,
  group: Users,
  "walking-talking-mock": ClipboardPen,
  workshop: Presentation,
  "revision-course": BookOpenCheck,
};

// PROTOTYPE (#203): a Service as a tile on the tutor's first screen. It
// borrows the shape of the tutors' tiles on Home but not their paper: white,
// with her tint as a strip along the top, so a Service never reads as a
// person. Top left, a dated Service shows its start as a calendar leaf (the
// tutors' tiles put their subject there); an undated one keeps the way to
// learn's icon. Then the pill, the title, when it is and what it costs. The short
// description stays for the enquiry page. While it can be booked the whole
// tile opens the enquiry page with it chosen; otherwise it isn't a link.
// Used on the tutor's profile; What's on keeps the fuller ServiceCard.
export function ServiceTile({
  service,
  tutor,
  ways,
  availability,
}: {
  service: Service;
  tutor: ServiceCardTutor;
  ways: readonly WayToLearnInfo[] | undefined;
  // Her Availability, in place of "Times to suit you" on an undated tile.
  availability?: string;
}) {
  const Icon = wayIcons[service.way] ?? User;
  const state = publicServiceState(service, tutor.intake);
  const bookable = isBookable(state);
  // Once it has started or ended it is grey paper with a grey dot: not hers
  // to book.
  const grey = state === "took-place" || state === "under-way";
  const pillTone = state === "full" ? "full" : state === "accepting" || state === "limited" ? state : "accepting";
  const title = serviceTitle(service, ways);
  // An untitled Service's title is already the way's name.
  const way = service.title?.trim() ? wayLabel(service.way, ways) : "";
  const start = service.startsAt ? ukClock(service.startsAt) : null;
  // The leaf already gives the date, so the line says only the rest.
  const when = start
    ? service.endsAt
      ? formatWhen(service)
      : [start.weekdayLong, formatWhen(service)].filter(Boolean).join(", ")
    : availability || "Times to suit you";
  const tint = grey ? "#D9D8E0" : tutor.tint;
  const facts = [service.level?.trim(), formatShape(service), formatServicePrice(service)].filter(Boolean).join(" · ");

  const body = (
    <>
      <span className="absolute inset-x-0 top-0 h-[8px] rounded-t-[3px]" style={{ backgroundColor: tint }} aria-hidden="true" />
      <div className="flex items-start justify-between gap-[6px] pt-[6px]">
        {start ? (
          <span
            className="shrink-0 flex flex-col items-center w-[40px] lg:w-[44px] rounded-[3px] overflow-hidden border border-foreground/20 bg-card leading-none"
            data-testid="service-tile-date"
          >
            <span className="w-full py-[3px] text-center text-[10px] font-semibold uppercase tracking-[0.06em]" style={{ backgroundColor: tint }}>
              {start.month}
            </span>
            <span className="py-[4px] text-[18px] lg:text-[20px] font-semibold tracking-[-0.02em]">{start.day}</span>
          </span>
        ) : (
          <Icon className="text-foreground shrink-0 w-[26px] h-[26px] lg:w-[30px] lg:h-[30px]" strokeWidth={1.6} aria-hidden="true" />
        )}
        <span
          className={`inline-flex items-center gap-[6px] rounded-full h-[22px] px-[8px] text-[12px] font-semibold leading-none whitespace-nowrap ${intakePillClasses[pillTone]}`}
          data-testid="service-card-pill"
        >
          <span className={`w-[7px] h-[7px] rounded-full ${grey ? "bg-foreground/40" : intakePillDotClasses[pillTone]}`} aria-hidden="true" />
          {publicServiceStateLabels[state]}
        </span>
      </div>
      <div className="mt-auto pt-[14px]">
        {way && <span className="block text-[12.5px] font-semibold leading-[1.3] text-foreground/80 mb-[2px]">{way}</span>}
        {/* Medium, not bold: on the public site only her name is bold. */}
        <h3 className="m-0 font-medium tracking-[-0.02em] leading-[1.1] text-[18px] lg:text-[21px] [text-wrap:balance]">{title}</h3>
        <span className="block mt-[6px] text-[13px] leading-[1.35] text-foreground/85 [text-wrap:balance]">{when}</span>
        {facts && <span className="block mt-[2px] text-[13px] leading-[1.35] font-semibold text-foreground">{facts}</span>}
      </div>
    </>
  );

  const base = "note-card relative flex flex-col w-full p-[12px] lg:p-[14px] min-h-[150px] lg:min-h-[168px] text-left text-foreground";
  const style = { "--tint": "hsl(var(--card))" } as React.CSSProperties;
  const testId = `service-card-${service.id}`;
  if (!bookable) {
    return (
      <article className={base} style={style} data-testid={testId}>
        {body}
      </article>
    );
  }
  return (
    <Link href={serviceEnquiryHref(tutor.slug, service.id)} className={base} style={style} data-testid={testId}>
      {body}
    </Link>
  );
}
