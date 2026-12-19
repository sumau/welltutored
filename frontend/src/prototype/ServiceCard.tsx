import type { CSSProperties } from "react";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { addMinutes, format, parseISO } from "date-fns";
import { intakePillClasses, intakePillDotClasses } from "@/lib/intake";
import { enquireHref, formatLength, formatPrice, hasEnded, isUnderWay, placesLabels, titleOf, ways, type ServiceView } from "./fixture";

// PROTOTYPE (#182): a Service as a calendar leaf, carried over from the #176
// Class card. Straight white paper, a block of the Tutor's tint at full
// strength holding the date and time (when undated, her Availability if the
// page has it, else "Times to suit you"), the
// places pill on its top edge; then the title (or the Way to learn's name),
// the Way to learn and who runs it, her note, and the length and price (the
// most students shows only on the booking page, to keep the card quiet). Used
// on What's on and, for every Service, on the Tutor's profile.
//
// It links straight to "Book a place" (/enquire?tutor=…&service=…) while it
// can be booked. It's not a link once it has started ("Under way"), ended
// ("Took place"), when it's full, or when its Tutor is full.
export function ServiceCard({
  item,
  showTutor = true,
  underMonth = false,
  preview = false,
  availability,
  className = "",
}: {
  item: ServiceView;
  showTutor?: boolean;
  // Under a month heading the leaf shows only the weekday and day.
  underMonth?: boolean;
  // In the Workspace editor or beside the form: not a link.
  preview?: boolean;
  // Her Availability, in her words, in place of "Times to suit you" on an
  // undated card. Only the profile passes it.
  availability?: string;
  className?: string;
}) {
  const { tutor } = item;
  const start = item.startsAt ? parseISO(item.startsAt) : null;
  const run = Boolean(item.endsAt);
  const past = hasEnded(item);
  const underWay = isUnderWay(item);
  const grey = past || underWay;
  const full = item.places === "full" || tutor.intake === "full";
  const bookable = !grey && !full && !preview;

  const pill = grey ? intakePillClasses.accepting : intakePillClasses[full ? "full" : item.places];
  const dot = grey ? "bg-foreground/40" : intakePillDotClasses[full ? "full" : item.places];
  const pillText = past ? "Took place" : underWay ? "Under way" : full ? "Full" : placesLabels[item.places];

  const day = (d: Date) => format(d, underMonth ? "EEE d" : "EEE d MMM");
  const time = start
    ? item.minutes ? `${format(start, "HH:mm")}–${format(addMinutes(start, item.minutes), "HH:mm")}` : format(start, "HH:mm")
    : "";
  const length = item.minutes ? formatLength(item.minutes) : "";
  const shape = item.meetings && item.meetings > 1 ? `${item.meetings} × ${length || "lessons"}` : length;

  // Under an untitled Service the title is already the Way to learn's name,
  // so on the profile (no Tutor to name) the Way isn't repeated.
  const wayLine = showTutor ? `${ways[item.way].label} with ${tutor.name}` : item.title ? ways[item.way].label : "";
  const sub = [wayLine, item.level].filter(Boolean) as string[];

  const body = (
    <>
      <span className={`absolute top-[-13px] right-[18px] z-10 inline-flex items-center gap-[8px] rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none ${pill} ${grey ? "text-foreground/70" : ""}`}>
        <span className={`w-[8px] h-[8px] rounded-full ${dot}`} aria-hidden="true" />
        {pillText}
      </span>

      <div className="rounded-t-[3px] flex flex-wrap items-baseline gap-x-[12px] gap-y-[4px] px-[20px] pt-[18px] pb-[14px] text-foreground" style={{ backgroundColor: tutor.tint }}>
        {start ? (
          <>
            <time dateTime={item.startsAt} className="text-[clamp(26px,2.2vw,30px)] leading-[1] tracking-[-0.04em] font-bold tabular-nums">
              {run ? "From " : ""}{day(start)}
            </time>
            <span className="text-[15px] font-semibold tabular-nums">
              {run ? (item.schedule || `until ${format(parseISO(item.endsAt!), "EEE d MMM")}`) : time}
            </span>
          </>
        ) : (
          availability ? (
            <span className="text-[20px] leading-[1.2] tracking-[-0.02em] font-bold [text-wrap:balance]">{availability}</span>
          ) : (
            <span className="text-[clamp(26px,2.2vw,30px)] leading-[1] tracking-[-0.04em] font-bold">Times to suit you</span>
          )
        )}
      </div>

      <div className="flex-1 flex flex-col px-[20px] pt-[16px] pb-[14px]">
        <h3 className="m-0 mb-[6px] flex items-start gap-[12px] text-[24px] leading-[1.08] tracking-[-0.03em] font-bold text-foreground">
          <span className="flex-1 [text-wrap:balance]">{titleOf(item)}</span>
          {bookable && <ArrowRight className="shrink-0 mt-0.5" size={22} strokeWidth={3} aria-hidden="true" />}
        </h3>
        {sub.length > 0 && (
          <p className="text-[15px] font-semibold text-foreground m-0 mb-[10px]">
            {sub.map((part, i) => (
              <span key={i}>{i > 0 && " · "}<span className={i > 0 ? "whitespace-nowrap" : ""}>{part}</span></span>
            ))}
          </p>
        )}
        {item.note && (
          <p className="text-[15px] text-foreground/75 leading-[1.55] m-0 mb-[14px]">{item.note}</p>
        )}
        <p className="mt-auto m-0 pt-[12px] border-t border-foreground/20 text-[15px] font-semibold text-foreground">
          {[shape, formatPrice(item)].filter(Boolean).join(" · ")}
        </p>
      </div>
    </>
  );

  const base = `note-card relative flex flex-col text-left border border-foreground/10 ${className}`;
  const style = { "--tint": "white" } as CSSProperties;
  if (!bookable) {
    return (
      <article className={base} style={style} data-testid={`service-card-${item.id}`}>
        {body}
      </article>
    );
  }
  return (
    <Link href={enquireHref(item)} className={base} style={style} data-testid={`service-card-${item.id}`}>
      {body}
    </Link>
  );
}
