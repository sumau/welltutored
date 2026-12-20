import * as React from "react";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import type { Service, ServiceIntake, WayToLearnInfo } from "@/client";
import { intakePillClasses, intakePillDotClasses } from "@/lib/intake";
import {
  formatDay,
  formatServicePrice,
  formatShape,
  formatWhen,
  isBookable,
  publicServiceState,
  publicServiceStateLabels,
  serviceEnquiryHref,
  serviceTitle,
  wayLabel,
} from "@/lib/services";

export type ServiceCardTutor = {
  name: string;
  slug: string;
  tint: string;
  intake: ServiceIntake;
};

// A Service as a calendar leaf: straight white paper, a block of the Tutor's
// tint holding the date and time, the pill on its top edge, then the title
// (or the Way to learn's name), who runs it, the short description in full,
// and the length and price. The most students shows only on the enquiry
// page, to keep the card quiet. Used on What's on and the Tutor's profile.
//
// While it can be booked it links to the enquiry page with the Service
// chosen. Once it has started or ended, or when it or its Tutor is full, it
// isn't a link and has no arrow.
export function ServiceCard({
  service,
  tutor,
  ways,
  showTutor = true,
  underMonth = false,
  availability,
  className = "",
}: {
  service: Service;
  tutor: ServiceCardTutor;
  ways: readonly WayToLearnInfo[] | undefined;
  // The profile leaves out her name, since the page is hers.
  showTutor?: boolean;
  // Under a month heading the leaf shows only the weekday and day.
  underMonth?: boolean;
  // Her Availability, in place of "Times to suit you" on an undated card.
  availability?: string;
  className?: string;
}) {
  const state = publicServiceState(service, tutor.intake);
  const grey = state === "took-place" || state === "under-way";
  const bookable = isBookable(state);
  const pillTone = grey ? "accepting" : state === "full" ? "full" : state;
  const dot = grey ? "bg-foreground/40" : intakePillDotClasses[pillTone];

  const title = serviceTitle(service, ways);
  // An untitled Service's title is already the Way to learn's name, so on
  // the profile (no Tutor to name) the Way isn't repeated.
  const way = wayLabel(service.way, ways);
  const wayLine = showTutor ? `${way} with ${tutor.name}` : service.title?.trim() ? way : "";
  const sub = [wayLine, service.level?.trim()].filter(Boolean) as string[];
  const facts = [formatShape(service), formatServicePrice(service)].filter(Boolean).join(" · ");

  const body = (
    <>
      <span
        className={`absolute top-[-13px] right-[18px] z-10 inline-flex items-center gap-[8px] rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none ${intakePillClasses[pillTone]} ${grey ? "text-foreground/70" : ""}`}
        data-testid="service-card-pill"
      >
        <span className={`w-[8px] h-[8px] rounded-full ${dot}`} aria-hidden="true" />
        {publicServiceStateLabels[state]}
      </span>

      <div
        className="rounded-t-[3px] flex flex-wrap items-baseline gap-x-[12px] gap-y-[4px] px-[20px] pt-[18px] pb-[14px] text-foreground"
        style={{ backgroundColor: tutor.tint }}
      >
        {service.startsAt ? (
          <>
            <time dateTime={service.startsAt} className="text-[clamp(26px,2.2vw,30px)] leading-[1] tracking-[-0.02em] font-medium tabular-nums">
              {service.endsAt ? "From " : ""}
              {formatDay(service.startsAt, !underMonth)}
            </time>
            <span className="text-[15px] font-semibold tabular-nums">{formatWhen(service)}</span>
          </>
        ) : availability ? (
          <span className="text-[20px] leading-[1.2] tracking-[-0.02em] font-medium [text-wrap:balance]">{availability}</span>
        ) : (
          <span className="text-[clamp(26px,2.2vw,30px)] leading-[1] tracking-[-0.02em] font-medium">Times to suit you</span>
        )}
      </div>

      <div className="flex-1 flex flex-col px-[20px] pt-[16px] pb-[14px]">
        <h3 className="m-0 mb-[6px] flex items-start gap-[12px] text-[24px] leading-[1.08] tracking-[-0.02em] font-medium text-foreground">
          <span className="flex-1 [text-wrap:balance]">{title}</span>
          {bookable && <ArrowRight className="shrink-0 mt-0.5" size={22} strokeWidth={3} aria-hidden="true" />}
        </h3>
        {sub.length > 0 && (
          <p className="text-[15px] font-semibold text-foreground m-0 mb-[10px]">
            {sub.map((part, index) => (
              <span key={index}>
                {index > 0 && " · "}
                <span className={index > 0 ? "whitespace-nowrap" : ""}>{part}</span>
              </span>
            ))}
          </p>
        )}
        {service.note && (
          <p className="text-[15px] text-foreground/75 leading-[1.55] m-0 mb-[14px]">{service.note}</p>
        )}
        <p className="mt-auto m-0 pt-[12px] border-t border-foreground/20 text-[15px] font-semibold text-foreground">{facts}</p>
      </div>
    </>
  );

  const base = `note-card relative flex flex-col text-left border border-foreground/10 ${className}`;
  const style = { "--tint": "white" } as React.CSSProperties;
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

export const serviceCardGrid =
  "list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]";
