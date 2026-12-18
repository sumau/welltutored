import * as React from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CARD_REST } from "@/components/TutorCard";
import { EmptyPage } from "@/pages/not-found";
import { intakeLabels, intakePillDotClasses } from "@/lib/intake";
import { SessionCard } from "./SessionCard";
import { firstName, formatLength, formatPrice, isDated, kindLabel, offerings, tutorBySlug, upcomingSessions, type Offering } from "./fixture";

// PROTOTYPE: the top of a tutor's profile with a new "What she offers"
// section: everything she teaches, in her own words, as white notes on her
// tint, then her dated Sessions as cards in her tint. The rest of the profile
// (About, Background, Learning with her) would follow unchanged.
export default function TutorOffers() {
  const { slug } = useParams<{ slug: string }>();
  const tutor = tutorBySlug(slug);
  if (!tutor) return <EmptyPage title="We couldn't find that tutor" message="Prototype tutors are the five from the seed data." />;

  const name = firstName(tutor.name);
  const isFull = tutor.intake === "full";
  const hers = offerings.filter((o) => o.tutorSlug === tutor.slug);
  const dates = upcomingSessions().filter((s) => s.tutor.slug === tutor.slug);
  // Arranged by Enquiry first, then the dated kinds.
  const ordered = [...hers].sort((a, b) => Number(isDated(a)) - Number(isDated(b)));

  return (
    <main className="flex-1" data-testid={`page-tutor-offers-${tutor.slug}`}>
      <div className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-6 flex justify-between items-center text-[14px] text-muted-foreground font-medium">
        <Link href="/" className="inline-flex items-center gap-2 hover:text-foreground transition-colors">
          <ArrowLeft size={15} /> All tutors
        </Link>
        <a href="#offers" className="hidden sm:inline hover:text-foreground">What she offers</a>
      </div>

      <section className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-[36px] md:pt-[56px] pb-[56px] md:pb-[72px]">
        <h1 className="text-[clamp(44px,5vw,68px)] leading-[1.02] tracking-[-0.04em] font-bold m-0 mb-[10px]">{tutor.name}</h1>
        <p className="text-[19px] font-semibold m-0 mb-[18px]">{tutor.subject}</p>
        <p className="flex items-center gap-[8px] text-[15px] font-semibold m-0 mb-[22px]">
          <span className={`w-[9px] h-[9px] rounded-full ${intakePillDotClasses[tutor.intake]}`} aria-hidden="true" />
          {intakeLabels[tutor.intake]}
        </p>
        <p className="max-w-[36em] text-muted-foreground text-[18px] leading-[1.6] m-0">{tutor.summary}</p>
        <div className="mt-[28px] flex flex-wrap items-center gap-x-[24px] gap-y-[14px]">
          {!isFull && (
            <Link href={`/enquire?tutor=${tutor.slug}`} className="rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors inline-flex w-fit">
              Ask about lessons with {name}
            </Link>
          )}
          {dates.length > 0 && (
            <a href="#dates" className="inline-flex items-center gap-2 text-[17px] font-semibold underline-offset-4 hover:underline">
              {dates.length === 1 ? "1 class coming up" : `${dates.length} classes coming up`} <ArrowRight size={16} />
            </a>
          )}
        </div>
      </section>

      <section id="offers" className="px-6 md:px-[30px] py-[60px] md:py-[88px] scroll-mt-[24px]" style={{ backgroundColor: tutor.tint }}>
        <div className="max-w-[1150px] mx-auto">
          <h2 className="text-[clamp(32px,3.8vw,48px)] leading-[1.05] tracking-[-0.03em] font-bold m-0 mb-[12px]">
            What {name} offers
          </h2>
          <p className="m-0 mb-[40px] max-w-[40em] text-[17px] leading-[1.6] text-foreground/85">
            {isFull
              ? `${name} isn't taking new one-to-one students just now, but her classes are open to book.`
              : `Lessons are arranged with ${name} by enquiry. Classes and mocks have set dates you can book.`}
          </p>
          <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[28px]">
            {ordered.map((offering, i) => (
              <li key={offering.id} className="flex">
                <OfferNote offering={offering} rest={CARD_REST[i % CARD_REST.length]} tutorFull={isFull} dateCount={dates.filter((d) => d.offering.id === offering.id).length} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="dates" className="px-6 md:px-[30px] py-[56px] md:py-[80px] scroll-mt-[24px]">
        <div className="max-w-[1150px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-[16px] mb-[44px]">
            <h2 className="text-[clamp(30px,3.4vw,40px)] leading-[1.1] tracking-[-0.03em] font-bold m-0">Coming up with {name}</h2>
            <Link href="/prototype/sessions" className="inline-flex items-center gap-2 text-[16px] font-semibold underline-offset-4 hover:underline w-fit">
              Every tutor's classes <ArrowRight size={16} />
            </Link>
          </div>
          {dates.length === 0 ? (
            <p className="m-0 text-muted-foreground text-[17px]">No classes on the calendar just now.</p>
          ) : (
            <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
              {dates.map((s, i) => (
                <li key={s.id} className="flex">
                  <SessionCard session={s} rest={CARD_REST[(i + 2) % CARD_REST.length]} showTutor={false} className="w-full" />
                </li>
              ))}
            </ul>
          )}
          <p className="mt-[64px] mb-0 pt-[18px] border-t border-dashed border-foreground/30 text-[14px] text-muted-foreground">
            Prototype: About, Background, Learning with {name} and the enquiry ending follow here, as on her profile today.
          </p>
        </div>
      </section>
    </main>
  );
}

export function OfferNote({ offering, rest, tutorFull, dateCount }: { offering: Offering; rest: string; tutorFull: boolean; dateCount: number }) {
  const dated = isDated(offering);
  return (
    <article
      className="note-card relative w-full flex flex-col px-[22px] pt-[24px] pb-[18px]"
      style={{ "--tint": "hsl(var(--card))", "--rest": rest } as React.CSSProperties}
    >
      <span className="absolute top-[-13px] left-[18px] inline-flex items-center rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none border-[1.5px] border-foreground/15 bg-white text-foreground">
        {kindLabel(offering)}
      </span>
      <h3 className="note-card-head text-[22px] leading-[1.15] tracking-[-0.02em] font-bold m-0 pb-[10px]">{offering.title}</h3>
      <div className="note-card-body flex-1 text-[15px] [--rule:26px]">
        <p className="m-0 line-clamp-4">{offering.description}</p>
        <span className="block font-semibold">
          {formatLength(offering.minutes)}{offering.meetings ? ` × ${offering.meetings}` : ""} · {formatPrice(offering.price)}
          {!dated && offering.price !== null ? " a lesson" : ""}
          {dated && offering.places ? ` · ${offering.places} places` : ""}
        </span>
        <span className="block">{offering.level}</span>
      </div>
      <div className="pt-[14px]">
        {dated ? (
          dateCount > 0 ? (
            <a href="#dates" className="inline-flex items-center gap-2 text-[15px] font-semibold underline underline-offset-4">
              {dateCount === 1 ? "1 date coming up" : `${dateCount} dates coming up`} <ArrowRight size={14} />
            </a>
          ) : (
            <span className="text-[15px] text-muted-foreground">No dates yet</span>
          )
        ) : tutorFull ? (
          <span className="text-[15px] text-muted-foreground">Full for now</span>
        ) : (
          <Link href={`/enquire?tutor=${offering.tutorSlug}`} className="inline-flex items-center gap-2 text-[15px] font-semibold underline underline-offset-4">
            Ask about this <ArrowRight size={14} />
          </Link>
        )}
      </div>
    </article>
  );
}
