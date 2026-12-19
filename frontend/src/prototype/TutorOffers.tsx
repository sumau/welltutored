import type { ReactNode } from "react";
import { Link, useParams, useSearch } from "wouter";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { addMinutes, format, parseISO } from "date-fns";
import { EmptyPage } from "@/pages/not-found";
import { intakeLabels, intakePillDotClasses } from "@/lib/intake";
import { ServiceCard } from "./ServiceCard";
import {
  currentServicesFor,
  enquireHref,
  firstName,
  formatPrice,
  formatShape,
  isDated,
  isUnderWay,
  placesLabels,
  titleOf,
  tutorBySlug,
  upcomingServices,
  wayOrder,
  ways,
  waysToLearnHref,
  type Service,
  type Way,
} from "./fixture";

// PROTOTYPE (#182): the top of a tutor's profile with "Ways to learn with
// <name>" under her intro: her current Services grouped by Way to learn,
// undated first, then dated by start.
//
// How dated Services show here is #182's open question, so the page has a
// switch (?dated=):
//   rows    – every dated Service gets its own row in the list
//   summary – one row per Way to learn ("3 coming up") linking to a
//             "Coming up with <name>" section of cards
//   next    – the list is undated only; the next three dated Services show
//             as cards, with a link to What's on for the rest
type DatedMode = "rows" | "summary" | "next";
const MODES: { mode: DatedMode; label: string }[] = [
  { mode: "rows", label: "A · a row each" },
  { mode: "summary", label: "B · a row per way" },
  { mode: "next", label: "C · next three" },
];

export default function TutorOffers() {
  const { slug } = useParams<{ slug: string }>();
  const raw = new URLSearchParams(useSearch()).get("dated");
  const mode: DatedMode = raw === "summary" || raw === "next" ? raw : "rows";
  const tutor = tutorBySlug(slug);
  if (!tutor) return <EmptyPage title="We couldn't find that tutor" message="Prototype tutors are the five from the seed data." />;

  const name = firstName(tutor.name);
  const isFull = tutor.intake === "full";
  const current = currentServicesFor(tutor.slug);
  const undated = current.filter((s) => !isDated(s));
  const dated = upcomingServices().filter((s) => s.tutor.slug === tutor.slug);

  // The rows in the list, in the code's Way to learn order.
  type Row = { kind: "service"; service: Service } | { kind: "summary"; way: Way; count: number };
  const rows: Row[] =
    mode === "rows"
      ? current.map((service) => ({ kind: "service", service }))
      : mode === "summary"
        ? wayOrder.flatMap((way): Row[] => {
            const own = undated.filter((s) => s.way === way).map((service): Row => ({ kind: "service", service }));
            const count = dated.filter((s) => s.way === way).length;
            return count ? [...own, { kind: "summary", way, count }] : own;
          })
        : undated.map((service) => ({ kind: "service", service }));

  const cards = mode === "summary" ? dated : mode === "next" ? dated.slice(0, 3) : [];

  return (
    <main className="flex-1" data-testid={`page-tutor-offers-${tutor.slug}`}>
      <div className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-6 flex flex-wrap gap-y-3 justify-between items-center text-[14px] text-muted-foreground font-medium">
        <Link href="/" className="inline-flex items-center gap-2 hover:text-foreground transition-colors">
          <ArrowLeft size={15} /> All tutors
        </Link>
        <nav aria-label="Prototype: dated Services on the profile" className="flex flex-wrap items-center gap-[6px] rounded-full border border-dashed border-foreground/30 px-[6px] py-[4px]">
          <span className="px-[8px] text-[13px]">Prototype · dated Services:</span>
          {MODES.map((m) => (
            <Link
              key={m.mode}
              href={`/prototype/tutors/${tutor.slug}?dated=${m.mode}`}
              className={`rounded-full px-[10px] py-[4px] text-[13px] font-semibold ${m.mode === mode ? "bg-foreground text-background" : "hover:text-foreground"}`}
            >
              {m.label}
            </Link>
          ))}
        </nav>
      </div>

      <section className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-[36px] md:pt-[56px] pb-[56px] md:pb-[72px]">
        <h1 className="text-[clamp(44px,5vw,68px)] leading-[1.02] tracking-[-0.04em] font-bold m-0 mb-[10px]">{tutor.name}</h1>
        <p className="text-[19px] font-semibold m-0 mb-[18px]">{tutor.subject}</p>
        <p className="flex items-center gap-[8px] text-[15px] font-semibold m-0 mb-[22px]">
          <span className={`w-[9px] h-[9px] rounded-full ${intakePillDotClasses[tutor.intake]}`} aria-hidden="true" />
          {intakeLabels[tutor.intake]}
        </p>
        <p className="max-w-[36em] text-muted-foreground text-[18px] leading-[1.6] m-0">{tutor.summary}</p>
        {!isFull && (
          <Link href={`/enquire?tutor=${tutor.slug}`} className="mt-[28px] rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors inline-flex w-fit">
            Ask about lessons with {name}
          </Link>
        )}

        <div id="offers" className="mt-[48px] max-w-[56rem] scroll-mt-[24px]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-[24px] gap-y-[6px] mb-[14px]">
            <h2 className="text-[22px] leading-[1.2] tracking-[-0.02em] font-bold m-0">Ways to learn with {name}</h2>
            <Link href="/prototype/ways-to-learn" className="inline-flex items-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline">
              What each way to learn is like <ArrowRight size={15} />
            </Link>
          </div>
          <ul role="list" className="list-none m-0 p-0 border-b border-border">
            {rows.map((row) => (
              <li key={row.kind === "service" ? row.service.id : `summary-${row.way}`} className="border-t border-border">
                {row.kind === "service" ? (
                  <ServiceLine service={row.service} tutorFull={isFull} />
                ) : (
                  <SummaryLine way={row.way} count={row.count} />
                )}
              </li>
            ))}
          </ul>
          {mode === "next" && dated.length > 0 && (
            <p className="m-0 mt-[12px] text-[15px]">
              <span className="text-muted-foreground">Plus </span>
              <a href="#dates" className="font-semibold underline underline-offset-4">
                {dated.length === 1 ? "1 date" : `${dated.length} dates`} you can book a place on
              </a>
            </p>
          )}
          {isFull && (
            <p className="m-0 mt-[12px] text-[15px] text-muted-foreground">{name} is full for now, so she isn't taking enquiries for lessons or places.</p>
          )}
        </div>
      </section>

      {cards.length > 0 && (
        <section id="dates" className="px-6 md:px-[30px] py-[56px] md:py-[80px] scroll-mt-[24px]">
          <div className="max-w-[1150px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-[16px] mb-[44px]">
              <h2 className="text-[clamp(30px,3.4vw,40px)] leading-[1.1] tracking-[-0.03em] font-bold m-0">Coming up with {name}</h2>
              <Link href="/prototype/whats-on" className="inline-flex items-center gap-2 text-[16px] font-semibold underline-offset-4 hover:underline w-fit">
                {mode === "next" && dated.length > cards.length ? `See all ${dated.length} on What's on` : "See what's on"} <ArrowRight size={16} />
              </Link>
            </div>
            <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
              {cards.map((c) => (
                <li key={c.id} className="flex">
                  <ServiceCard item={c} showTutor={false} className="w-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <div className="max-w-[1150px] mx-auto px-6 md:px-[30px] pb-[56px]">
        <p className="m-0 pt-[18px] border-t border-dashed border-foreground/30 text-[14px] text-muted-foreground">
          Prototype: About, Background, Learning with {name} and the enquiry ending follow here, as on her profile today. The Session rate row is gone: her one-to-one price replaces it.
        </p>
      </div>
    </main>
  );
}

// One Service in "Ways to learn with <name>". Left: its title, or the Way to
// learn's name with no title, and under a title the Way to learn (linking to
// Ways to learn). Middle: the date if dated, length and price, her note.
// Right: "Ask about this" (undated) or "Book a place" (dated), both to
// /enquire?tutor=…&service=….
export function ServiceLine({ service, tutorFull, preview = false }: { service: Service; tutorFull: boolean; preview?: boolean }) {
  const way = ways[service.way];
  const dated = isDated(service);
  const start = dated ? parseISO(service.startsAt!) : null;
  const underWay = isUnderWay(service);
  const full = service.places === "full";
  const wayLink = preview ? way.label : (
    <Link href={waysToLearnHref(service.way)} className="underline-offset-4 decoration-2 decoration-foreground/25 underline hover:decoration-foreground">
      {service.title ? way.label : way.plural}
    </Link>
  );
  const when = start
    ? service.endsAt
      ? `From ${format(start, "EEE d MMM")}`
      : `${format(start, "EEE d MMM")}, ${format(start, "HH:mm")}${service.minutes ? `–${format(addMinutes(start, service.minutes), "HH:mm")}` : ""}`
    : "";
  const facts = [when, formatShape(service), formatPrice(service)].filter(Boolean).join(" · ");

  let action: ReactNode = null;
  if (!preview) {
    if (tutorFull) action = <span className="text-muted-foreground">Full for now</span>;
    else if (underWay) action = <span className="text-muted-foreground">Under way</span>;
    else if (full) action = <span className="text-muted-foreground">Full</span>;
    else
      action = (
        <Link href={enquireHref(service)} className="inline-flex items-center gap-2 font-semibold underline underline-offset-4 whitespace-nowrap">
          {dated ? "Book a place" : "Ask about this"} <ArrowRight size={14} />
        </Link>
      );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)_auto] gap-x-[22px] gap-y-[4px] py-[14px] items-baseline">
      <div>
        <b className="block text-[17px] font-bold leading-[1.3]">{service.title ? service.title : wayLink}</b>
        {service.title && <span className="block text-[14px] font-semibold text-muted-foreground">{wayLink}</span>}
      </div>
      <div className="min-w-0 text-[15px] leading-[1.55]">
        <span className="font-semibold tabular-nums">{facts}</span>
        {service.places === "limited" && !underWay && (
          <span className="ml-[10px] inline-flex items-center gap-[6px] text-[13px] font-semibold whitespace-nowrap">
            <span className={`w-[7px] h-[7px] rounded-full ${intakePillDotClasses.limited}`} aria-hidden="true" />
            {placesLabels.limited}
          </span>
        )}
        {service.note && <span className="block text-muted-foreground">{service.note}</span>}
      </div>
      <div className="text-[15px]">{action}</div>
    </div>
  );
}

// Option B's row: one per dated Way to learn, linking down to the cards.
function SummaryLine({ way, count }: { way: Way; count: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)_auto] gap-x-[22px] gap-y-[4px] py-[14px] items-baseline">
      <b className="text-[17px] font-bold">
        <Link href={waysToLearnHref(way)} className="underline-offset-4 decoration-2 decoration-foreground/25 underline hover:decoration-foreground">
          {ways[way].plural}
        </Link>
      </b>
      <span className="text-[15px] font-semibold">On set dates</span>
      <a href="#dates" className="inline-flex items-center gap-2 text-[15px] font-semibold underline underline-offset-4 whitespace-nowrap">
        {count} coming up <ArrowRight size={14} />
      </a>
    </div>
  );
}
