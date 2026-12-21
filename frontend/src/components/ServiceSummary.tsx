import * as React from "react";
import { ChevronDown } from "lucide-react";
import type { Service, WayToLearnInfo } from "@/client";
import { intakePillClasses, intakePillDotClasses } from "@/lib/intake";
import {
  descriptionParagraphs,
  formatMaxStudents,
  formatServicePrice,
  formatShape,
  formatWhen,
  serviceIntakeLabels,
  serviceTitle,
  calendarDay,
  wayLabel,
} from "@/lib/services";

// The Service at the top of the enquiry page, in place of the steps and her
// card. A compact strip with no outer box, so it doesn't compete with the
// form's paper: a block of her tint with the date ("Ongoing" when undated),
// then the title, who runs it, her Availability when undated, the time,
// length, most students and price, and the Intake pill. Under it the short
// description, then the long one, if written, behind a toggle that starts
// closed, so on a phone the form follows straight after.
export function ServiceSummary({
  service,
  tutor,
  ways,
  className = "",
}: {
  service: Service;
  tutor: { name: string; tint: string; availability: string };
  ways: readonly WayToLearnInfo[] | undefined;
  className?: string;
}) {
  const start = service.startsAt ? calendarDay(service.startsAt) : null;
  const facts = [formatShape(service), formatMaxStudents(service), formatServicePrice(service)]
    .filter(Boolean)
    .join(" · ");
  // Untitled, the title is already the Way to learn's name, so it isn't repeated.
  const who = [
    service.title?.trim() ? `${wayLabel(service.way, ways)} with ${tutor.name}` : `With ${tutor.name}`,
    service.level?.trim(),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className={`flex flex-col gap-[14px] ${className}`} aria-label="What you're asking about" data-testid="service-summary">
      <div className="flex items-stretch gap-[16px]">
        <div
          className="shrink-0 w-[84px] rounded-[6px] flex flex-col items-center justify-center text-center px-[8px] py-[10px] text-foreground"
          style={{ backgroundColor: tutor.tint }}
        >
          {start ? (
            <time dateTime={service.startsAt!} className="flex flex-col items-center leading-none">
              <span className="text-[13px] font-semibold uppercase tracking-[0.06em]">{service.endsAt ? "From" : start.weekday}</span>
              <span className="text-[36px] font-bold tracking-[-0.04em] tabular-nums my-[2px]">{start.day}</span>
              <span className="text-[13px] font-semibold uppercase tracking-[0.06em]">{start.month}</span>
            </time>
          ) : (
            <span className="text-[15px] font-bold leading-[1.15]">Ongoing</span>
          )}
        </div>

        <div className="min-w-0 flex flex-col gap-[4px] py-[2px]">
          <h2 className="m-0 text-[22px] leading-[1.1] tracking-[-0.02em] font-medium text-foreground [text-wrap:balance]" data-testid="service-summary-title">
            {serviceTitle(service, ways)}
          </h2>
          <p className="m-0 text-[15px] font-semibold text-foreground">{who}</p>
          {!start && tutor.availability && <p className="m-0 text-[15px] text-foreground/75">{tutor.availability}</p>}
          <p className="m-0 text-[15px] text-foreground/75 tabular-nums">
            {[formatWhen(service), facts].filter(Boolean).join(" · ")}
          </p>
          <span className={`mt-[6px] w-fit inline-flex items-center gap-[8px] rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none ${intakePillClasses[service.intake]}`}>
            <span className={`w-[8px] h-[8px] rounded-full ${intakePillDotClasses[service.intake]}`} aria-hidden="true" />
            {serviceIntakeLabels[service.intake]}
          </span>
        </div>
      </div>

      {(service.note || service.description) && (
        <div className="flex flex-col gap-[10px] border-t border-foreground/15 pt-[12px]">
          {service.note && <p className="m-0 text-[15px] text-foreground/85 leading-[1.6]">{service.note}</p>}
          {service.description && (
            <details className="group">
              <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-[6px] text-[15px] font-semibold text-foreground underline-offset-4 hover:underline">
                {start ? "What happens on the day" : "More about this"}
                <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="mt-[10px] grid gap-[10px] text-[15px] text-foreground/85 leading-[1.6]">
                {descriptionParagraphs(service.description).map((paragraph, index) => (
                  <p key={index} className="m-0">{paragraph}</p>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </section>
  );
}
