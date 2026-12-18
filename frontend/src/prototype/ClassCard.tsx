import type { CSSProperties } from "react";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { addMinutes, format, parseISO } from "date-fns";
import { intakePillClasses, intakePillDotClasses } from "@/lib/intake";
import { formatLength, formatPrice, hasStarted, kinds, placesLabels, type ClassView } from "./fixture";

// PROTOTYPE: a dated Class as a calendar leaf, so it reads as an event to
// book beside the tutors' tilted note cards on Home without clashing with
// them. It is paper like a note card (3px corners, the paper shadow, the lift
// on hover) but straight and unruled: a block of the Tutor's tint at full
// strength holds the date and time, with the places pill stuck on its top
// edge where a tutor card has her intake; then on white the title, the kind
// and who runs it, the description, and the length and price.
// A past Class is the same leaf, not a link, with a grey "Took place" pill.
// A Class under way (started, not ended) still links, with a grey "Under way"
// pill, but its page has no "Book a place".
export function ClassCard({
  item,
  showTutor = true,
  past = false,
  underMonth = false,
  preview = false,
  className = "",
}: {
  item: ClassView;
  showTutor?: boolean;
  past?: boolean;
  // Under a month heading the leaf shows only the weekday and day, as a
  // calendar page does; anywhere else it keeps the month.
  underMonth?: boolean;
  // In the Workspace editor: not a link.
  preview?: boolean;
  className?: string;
}) {
  const { tutor } = item;
  const dated = Boolean(item.startsAt);
  const start = dated ? parseISO(item.startsAt) : null;
  const end = start ? addMinutes(start, item.minutes) : null;
  const several = item.meetings > 1;
  const underWay = !past && dated && hasStarted(item);
  const grey = past || underWay;

  const pill = grey ? intakePillClasses.accepting : intakePillClasses[item.places];
  const dot = grey ? "bg-foreground/40" : intakePillDotClasses[item.places];
  const pillText = past ? "Took place" : underWay ? "Under way" : placesLabels[item.places];

  const body = (
    <>
      <span className={`absolute top-[-13px] right-[18px] z-10 inline-flex items-center gap-[8px] rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none ${pill} ${grey ? "text-foreground/70" : ""}`}>
        <span className={`w-[8px] h-[8px] rounded-full ${dot}`} aria-hidden="true" />
        {pillText}
      </span>

      <div className="rounded-t-[3px] flex flex-wrap items-baseline gap-x-[12px] gap-y-[4px] px-[20px] pt-[18px] pb-[14px] text-foreground" style={{ backgroundColor: tutor.tint }}>
        {start && end ? (
          <>
            <time dateTime={item.startsAt} className="text-[clamp(26px,2.2vw,30px)] leading-[1] tracking-[-0.04em] font-bold tabular-nums">
              {several ? "From " : ""}{format(start, underMonth ? "EEE d" : "EEE d MMM")}
            </time>
            <span className="text-[15px] font-semibold tabular-nums">
              {several ? `${item.meetings} lessons, ` : ""}{format(start, "HH:mm")}–{format(end, "HH:mm")}
            </span>
          </>
        ) : (
          <span className="text-[clamp(26px,2.2vw,30px)] leading-[1] tracking-[-0.04em] font-bold">Date to come</span>
        )}
      </div>

      <div className="flex-1 flex flex-col px-[20px] pt-[16px] pb-[14px]">
        <h3 className="m-0 mb-[6px] flex items-start gap-[12px] text-[24px] leading-[1.08] tracking-[-0.03em] font-bold text-foreground">
          <span className="flex-1 [text-wrap:balance]">{item.title}</span>
          {!past && !preview && <ArrowRight className="shrink-0 mt-0.5" size={22} strokeWidth={3} aria-hidden="true" />}
        </h3>
        <p className="text-[15px] font-semibold text-foreground m-0 mb-[10px]">
          {kinds[item.kind].label}{showTutor ? ` with ${tutor.name}` : ""} · <span className="whitespace-nowrap">{item.level}</span>
        </p>
        <p className="text-[15px] text-foreground/75 leading-[1.55] m-0 mb-[14px] line-clamp-2">
          {item.description}
        </p>
        <p className="mt-auto m-0 pt-[12px] border-t border-foreground/20 text-[15px] font-semibold text-foreground">
          {formatLength(item.minutes)}
          {several ? " each" : ""} · {formatPrice(item.price)}
        </p>
      </div>
    </>
  );

  const base = `note-card relative flex flex-col text-left border border-foreground/10 ${className}`;
  const style = { "--tint": "white" } as CSSProperties;
  if (past || preview) {
    return (
      <article className={base} style={style} data-testid={`class-card-${item.id}`}>
        {body}
      </article>
    );
  }
  return (
    <Link href={`/prototype/sessions/${item.id}`} className={base} style={style} data-testid={`class-card-${item.id}`}>
      {body}
    </Link>
  );
}
