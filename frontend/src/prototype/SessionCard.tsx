import * as React from "react";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { addMinutes, format, parseISO } from "date-fns";
import { formatLength, formatPrice, kindLabel, type SessionView } from "./fixture";

// PROTOTYPE: a dated Session as a note card in its Tutor's tint. The kind is a
// white label stuck on the top edge, like the intake pill on a tutor card; the
// date leads, then the title over the heavy rule, then the Tutor's name.
export function SessionCard({
  session,
  rest,
  showTutor = true,
  className = "",
}: {
  session: SessionView;
  rest: string;
  showTutor?: boolean;
  className?: string;
}) {
  const { offering, tutor, placesLeft } = session;
  const start = parseISO(session.startsAt);
  const end = addMinutes(start, offering.minutes);
  const full = placesLeft === 0;
  const few = !full && placesLeft <= 3;

  return (
    <Link
      href={`/prototype/sessions/${session.id}`}
      className={`note-card relative flex flex-col px-[20px] pt-[22px] pb-[14px] ${className}`}
      style={{ "--tint": tutor.tint, "--rest": rest } as React.CSSProperties}
      data-testid={`session-card-${session.id}`}
    >
      <span className="absolute top-[-13px] left-[18px] inline-flex items-center rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none border-[1.5px] border-foreground/15 bg-white text-foreground">
        {kindLabel(offering)}
      </span>
      <p className="m-0 mb-[6px] text-[15px] font-semibold tabular-nums">
        <time dateTime={session.startsAt}>{format(start, "EEE d MMM")}</time>
        <span aria-hidden="true"> · </span>
        {format(start, "HH:mm")}–{format(end, "HH:mm")}
      </p>
      <h3 className="note-card-head m-0 pb-[10px] flex items-start gap-[12px] text-[22px] leading-[1.1] tracking-[-0.03em] font-bold">
        <span className="flex-1 [text-wrap:balance]">{offering.title}</span>
        <ArrowRight className="shrink-0 mt-0.5" size={22} strokeWidth={3} aria-hidden="true" />
      </h3>
      <div className="note-card-body flex-1 text-[15px] [--rule:26px]">
        {showTutor && <b className="block text-[17px] font-bold">{tutor.name}</b>}
        <span className="block">
          {offering.subject} · {offering.level}
        </span>
        <span className="block">
          {formatLength(offering.minutes)}
          {offering.meetings ? ` × ${offering.meetings} evenings` : ""} · {formatPrice(offering.price)}
        </span>
        <span className={`block ${full || few ? "font-bold" : ""}`}>
          {full ? "No places left" : few ? `Only ${placesLeft} ${placesLeft === 1 ? "place" : "places"} left` : `${placesLeft} places left`}
        </span>
      </div>
    </Link>
  );
}
