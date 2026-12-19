import { ChevronDown } from "lucide-react";
import { addMinutes, format, parseISO } from "date-fns";
import { intakePillClasses, intakePillDotClasses } from "@/lib/intake";
import { formatLength, formatMaxPlaces, formatPrice, placesLabels, titleOf, ways, type ServiceView } from "./fixture";

// PROTOTYPE (#182): the Service at the top of "Book a place", in place of its
// extended card. A compact strip: a block of the Tutor's tint with the date,
// then the title, who runs it, the length, most students, price and places. No outer box, so
// it doesn't compete with the form's paper. Under it, her short description,
// then her long one, if she wrote one, behind "What happens on the day",
// closed to start with, so on a phone the form follows straight after.
// Undated, the leaf reads "Ongoing", and her Availability, when she has one,
// sits on its own line under who runs it.
export function ServiceSummary({ item, availability, className = "" }: { item: ServiceView; availability?: string; className?: string }) {
  const { tutor } = item;
  const start = item.startsAt ? parseISO(item.startsAt) : null;
  const run = Boolean(item.endsAt);
  const time = start
    ? item.minutes ? `${format(start, "HH:mm")}–${format(addMinutes(start, item.minutes), "HH:mm")}` : format(start, "HH:mm")
    : "";
  const length = item.minutes ? formatLength(item.minutes) : "";
  const shape = item.meetings && item.meetings > 1 ? `${item.meetings} × ${length || "lessons"}` : length;
  const facts = [shape, formatMaxPlaces(item), formatPrice(item)].filter(Boolean).join(" · ");
  // Untitled, the title is already the Way to learn's name, so it isn't repeated.
  const who = [item.title ? `${ways[item.way].label} with ${tutor.name}` : `With ${tutor.name}`, item.level].filter(Boolean).join(" · ");

  return (
    <section className={`flex flex-col gap-[14px] ${className}`} aria-label="What you're booking" data-testid="service-summary">
      <div className="flex items-stretch gap-[16px]">
        {/* The leaf: weekday, a big day number, month; or "Ongoing". */}
        <div
          className="shrink-0 w-[84px] rounded-[6px] flex flex-col items-center justify-center text-center px-[8px] py-[10px] text-foreground"
          style={{ backgroundColor: tutor.tint }}
        >
          {start ? (
            <time dateTime={item.startsAt} className="flex flex-col items-center leading-none">
              <span className="text-[13px] font-semibold uppercase tracking-[0.06em]">{run ? "From" : format(start, "EEE")}</span>
              <span className="text-[36px] font-bold tracking-[-0.04em] tabular-nums my-[2px]">{format(start, "d")}</span>
              <span className="text-[13px] font-semibold uppercase tracking-[0.06em]">{format(start, "MMM")}</span>
            </time>
          ) : (
            <span className="text-[15px] font-bold leading-[1.15]">Ongoing</span>
          )}
        </div>

        <div className="min-w-0 flex flex-col gap-[4px] py-[2px]">
          <h2 className="m-0 text-[22px] leading-[1.1] tracking-[-0.03em] font-bold text-foreground [text-wrap:balance]">
            {titleOf(item)}
          </h2>
          <p className="m-0 text-[15px] font-semibold text-foreground">{who}</p>
          {!start && availability && <p className="m-0 text-[15px] text-foreground/75">{availability}</p>}
          <p className="m-0 text-[15px] text-foreground/75 tabular-nums">
            {[start ? (run ? item.schedule || `until ${format(parseISO(item.endsAt!), "EEE d MMM")}` : time) : "", facts].filter(Boolean).join(" · ")}
          </p>
          <span className={`mt-[6px] w-fit inline-flex items-center gap-[8px] rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none ${intakePillClasses[item.places]}`}>
            <span className={`w-[8px] h-[8px] rounded-full ${intakePillDotClasses[item.places]}`} aria-hidden="true" />
            {placesLabels[item.places]}
          </span>
        </div>
      </div>

      {(item.note || item.description) && (
        <div className="flex flex-col gap-[10px] border-t border-foreground/15 pt-[12px]">
          {item.note && <p className="m-0 text-[15px] text-foreground/85 leading-[1.6]">{item.note}</p>}
          {item.description && (
        <details className="group">
          <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-[6px] text-[15px] font-semibold text-foreground underline-offset-4 hover:underline">
            {start ? "What happens on the day" : "More about this"}
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="mt-[10px] grid gap-[10px] text-[15px] text-foreground/85 leading-[1.6]">
            {item.description.split(/\n\s*\n/).map((para, i) => <p key={i} className="m-0">{para}</p>)}
          </div>
        </details>
          )}
        </div>
      )}
    </section>
  );
}
