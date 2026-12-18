import type { CSSProperties } from "react";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { addMinutes, format, parseISO } from "date-fns";
import { intakePillClasses, intakePillDotClasses } from "@/lib/intake";
import { formatLength, formatPrice, kindLabel, type SessionView } from "./fixture";

// PROTOTYPE: a dated Session as a calendar leaf, so it reads as an event to
// book beside the tutors' tilted note cards on Home without clashing with
// them. It is paper like a note card (3px corners, the paper shadow, the lift
// on hover) but straight and unruled: a block of the Tutor's tint at full
// strength holds the date and time, with the places pill stuck on its top
// edge where a tutor card has her intake; then on white the title, the kind
// and who runs it, the description, and the length and price.
// A past Session is the same leaf, not a link: its pill says how many came.
export function SessionCard({
  session,
  showTutor = true,
  past = false,
  underMonth = false,
  className = "",
}: {
  session: SessionView;
  showTutor?: boolean;
  past?: boolean;
  // Under a month heading the leaf shows only the weekday and day, as a
  // calendar page does; anywhere else it keeps the month.
  underMonth?: boolean;
  className?: string;
}) {
  const { offering, tutor, placesLeft } = session;
  const start = parseISO(session.startsAt);
  const end = addMinutes(start, offering.minutes);
  const full = placesLeft === 0;
  const few = !full && placesLeft <= 3;

  // The pill matches the intake pill: white while there are places, the
  // full pale indigo when there are none.
  const pill = full && !past ? intakePillClasses.full : intakePillClasses.accepting;
  const dot = past ? "bg-foreground/40" : full ? intakePillDotClasses.full : few ? intakePillDotClasses.limited : intakePillDotClasses.accepting;
  const pillText = past
    ? `${session.placesTaken} came`
    : full
      ? "No places left"
      : few
        ? `Only ${placesLeft} ${placesLeft === 1 ? "place" : "places"} left`
        : `${placesLeft} places left`;

  const body = (
    <>
      <span className={`absolute top-[-13px] right-[18px] z-10 inline-flex items-center gap-[8px] rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none ${pill}`}>
        <span className={`w-[8px] h-[8px] rounded-full ${dot}`} aria-hidden="true" />
        {pillText}
      </span>

      <div className="rounded-t-[3px] flex flex-wrap items-baseline gap-x-[12px] gap-y-[4px] px-[20px] pt-[18px] pb-[14px] text-foreground" style={{ backgroundColor: tutor.tint }}>
        <time dateTime={session.startsAt} className="text-[clamp(26px,2.2vw,30px)] leading-[1] tracking-[-0.04em] font-bold tabular-nums">
          {offering.meetings ? "From " : ""}{format(start, underMonth ? "EEE d" : "EEE d MMM")}
        </time>
        <span className="text-[15px] font-semibold tabular-nums">
          {offering.meetings ? `${offering.meetings} evenings, ` : ""}{format(start, "HH:mm")}–{format(end, "HH:mm")}
        </span>
      </div>

      <div className="flex-1 flex flex-col px-[20px] pt-[16px] pb-[14px]">
        <h3 className="m-0 mb-[6px] flex items-start gap-[12px] text-[24px] leading-[1.08] tracking-[-0.03em] font-bold text-foreground">
          <span className="flex-1 [text-wrap:balance]">{offering.title}</span>
          {!past && <ArrowRight className="shrink-0 mt-0.5" size={22} strokeWidth={3} aria-hidden="true" />}
        </h3>
        <p className="text-[15px] font-semibold text-foreground m-0 mb-[10px]">
          {kindLabel(offering)}{showTutor ? ` with ${tutor.name}` : ""} · <span className="whitespace-nowrap">{offering.level}</span>
        </p>
        <p className="text-[15px] text-foreground/75 leading-[1.55] m-0 mb-[14px] line-clamp-2">
          {offering.description}
        </p>
        <p className="mt-auto m-0 pt-[12px] border-t border-foreground/20 text-[15px] font-semibold text-foreground">
          {formatLength(offering.minutes)}
          {offering.meetings ? " each" : ""} · {formatPrice(offering.price)}
        </p>
      </div>
    </>
  );

  const base = `note-card relative flex flex-col text-left border border-foreground/10 ${className}`;
  const style = { "--tint": "white" } as CSSProperties;
  if (past) {
    return (
      <article className={base} style={style} data-testid={`session-card-${session.id}`}>
        {body}
      </article>
    );
  }
  return (
    <Link href={`/prototype/sessions/${session.id}`} className={base} style={style} data-testid={`session-card-${session.id}`}>
      {body}
    </Link>
  );
}
