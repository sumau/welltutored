import * as React from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft } from "lucide-react";
import { addMinutes, format, parseISO } from "date-fns";
import { CARD_REST } from "@/components/TutorCard";
import { EmptyPage } from "@/pages/not-found";
import { SessionCard } from "./SessionCard";
import { firstName, formatLength, formatPrice, kindLabel, sessions, upcomingSessions, viewSession } from "./fixture";

// PROTOTYPE: one dated Session. What happens in it on the left; on the right,
// a note card in the Tutor's tint holding the date and the booking step,
// which stops at "sign in or create an account".
export default function SessionDetail() {
  const { id } = useParams<{ id: string }>();
  const raw = sessions.find((s) => s.id === id);

  if (!raw) {
    return <EmptyPage title="We couldn't find that session" message="It may have finished or been taken down. Every upcoming session is on the sessions page." />;
  }
  const session = viewSession(raw);
  const { offering, tutor, placesLeft } = session;
  const name = firstName(tutor.name);
  const start = parseISO(session.startsAt);
  const end = addMinutes(start, offering.minutes);
  const full = placesLeft === 0;
  const others = upcomingSessions().filter((s) => s.tutor.slug === tutor.slug && s.id !== session.id);

  const rows = [
    { label: "When", value: `${format(start, "EEEE d MMMM yyyy")}, ${format(start, "HH:mm")}–${format(end, "HH:mm")} UK time${offering.meetings ? `, then weekly for ${offering.meetings} evenings` : ""}` },
    { label: "Length", value: formatLength(offering.minutes) + (offering.meetings ? ` each, ${offering.meetings} sessions` : "") },
    { label: "For", value: `${offering.level} ${offering.subject}` },
    { label: "Price", value: offering.price === null ? "Free" : `${formatPrice(offering.price)}${offering.meetings ? " for the course" : ""}, paid to ${name} directly` },
    { label: "Places", value: full ? `All ${offering.places} taken` : `${placesLeft} of ${offering.places} left` },
    { label: "Booking", value: `Ask ${name} for a place with a short form. She confirms it herself.` },
    { label: "Where", value: `Online. ${name} sends the link to everyone booked.` },
  ];

  return (
    <main className="flex-1" data-testid="page-session">
      <div className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-6 text-[14px] text-muted-foreground font-medium">
        <Link href="/prototype/sessions" className="inline-flex items-center gap-2 hover:text-foreground transition-colors">
          <ArrowLeft size={15} /> All sessions
        </Link>
      </div>

      <section className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-[36px] md:pt-[56px] pb-[56px] md:pb-[72px] grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-[48px] lg:gap-[72px] items-start">
        <div>
          <h1 className="text-[clamp(38px,4.4vw,60px)] leading-[1.02] tracking-[-0.04em] font-bold m-0 mb-[18px]">
            {offering.title}
          </h1>
          <p className="m-0 mb-[28px] text-[19px] font-semibold">
            {kindLabel(offering)} with{" "}
            <Link href={`/prototype/tutors/${tutor.slug}`} className="underline underline-offset-4 decoration-2 hover:text-primary-border">
              {tutor.name}
            </Link>
          </p>
          <p className="max-w-[36em] text-muted-foreground text-[18px] leading-[1.6] m-0 mb-[36px]">
            {offering.description}
          </p>
          {offering.kind === "mock" && (
            <div className="max-w-[36em] mb-[36px] border-t-2 border-foreground pt-[18px]">
              <b className="block text-[20px] font-semibold mb-[6px]">How a walking-talking mock works</b>
              <p className="m-0 text-muted-foreground text-[16px] leading-[1.6]">
                {name} sits the paper live on screen and talks through every decision as she makes it. Students watch, try
                the same question alongside her if they like, and ask questions in the chat. Cameras stay off for students.
              </p>
            </div>
          )}
          <dl className="border-t border-border m-0">
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-[110px_1fr] gap-[22px] py-[15px] border-b border-border text-[15px] leading-[1.55]">
                <dt className="font-semibold text-foreground">{row.label}</dt>
                <dd className="m-0 text-muted-foreground">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <aside
          className="note-card m-0 px-[26px] md:px-[32px] pt-[24px] md:pt-[30px] pb-[26px] lg:sticky lg:top-[24px]"
          style={{ "--tint": tutor.tint, "--rest": "1deg" } as React.CSSProperties}
          aria-labelledby="book-heading"
        >
          <h2 id="book-heading" className="note-card-head text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 pb-[12px]">
            {format(start, "EEE d MMMM")}
          </h2>
          <div className="note-card-body text-[17px] [--rule:30px]">
            <span className="block font-semibold tabular-nums">{format(start, "HH:mm")}–{format(end, "HH:mm")} UK time</span>
            <span className="block">{formatPrice(offering.price)}{offering.price !== null ? `, paid to ${name}` : ""}</span>
            <span className="block">{full ? "No places left" : `${placesLeft} ${placesLeft === 1 ? "place" : "places"} left`}</span>
            <span className="block">&nbsp;</span>
          </div>

          {full ? (
            <div className="mt-[18px]">
              <p className="m-0 mb-[14px] text-[16px] leading-[1.5]">This one is full.</p>
              <Link href={`/prototype/tutors/${tutor.slug}`} className="font-semibold underline underline-offset-4">
                See {name}'s other dates
              </Link>
            </div>
          ) : (
            <div className="mt-[18px]">
              <Link
                href={`/prototype/sessions/${session.id}/book`}
                className="block text-center w-full rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors"
              >
                Book a place
              </Link>
              <p className="m-0 mt-[12px] text-[14px] leading-[1.5]">
                Send {name} a short form. She confirms your place herself and tells you how to pay.
              </p>
            </div>
          )}
        </aside>
      </section>

      {others.length > 0 && (
        <section className="px-6 md:px-[30px] py-[56px] md:py-[80px] border-t border-border">
          <div className="max-w-[1150px] mx-auto">
            <h2 className="text-[clamp(30px,3.4vw,40px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 mb-[40px]">
              More with {name}
            </h2>
            <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
              {others.map((s, i) => (
                <li key={s.id} className="flex">
                  <SessionCard session={s} rest={CARD_REST[i % CARD_REST.length]} showTutor={false} className="w-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
