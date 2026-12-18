import { Link, useParams } from "wouter";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { EmptyPage } from "@/pages/not-found";
import { intakeLabels, intakePillDotClasses } from "@/lib/intake";
import { ClassCard } from "./ClassCard";
import { firstName, formatLength, formatPrice, isDatedKind, kinds, servicesFor, tutorBySlug, upcomingClasses, waysToLearnHref, type Service } from "./fixture";

// PROTOTYPE: the top of a tutor's profile with a compact "Ways to learn with
// <name>" list under her intro: one row per kind she has ticked, Enquiry kinds
// first. Ways to learn explains each kind, so a row only adds what's hers.
// Then her upcoming Classes. The rest of the profile would follow unchanged.
export default function TutorOffers() {
  const { slug } = useParams<{ slug: string }>();
  const tutor = tutorBySlug(slug);
  if (!tutor) return <EmptyPage title="We couldn't find that tutor" message="Prototype tutors are the five from the seed data." />;

  const name = firstName(tutor.name);
  const isFull = tutor.intake === "full";
  const hers = servicesFor(tutor.slug);
  const dates = upcomingClasses().filter((c) => c.tutor.slug === tutor.slug);

  return (
    <main className="flex-1" data-testid={`page-tutor-offers-${tutor.slug}`}>
      <div className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-6 flex justify-between items-center text-[14px] text-muted-foreground font-medium">
        <Link href="/" className="inline-flex items-center gap-2 hover:text-foreground transition-colors">
          <ArrowLeft size={15} /> All tutors
        </Link>
        <a href="#offers" className="hidden sm:inline hover:text-foreground">Ways to learn with her</a>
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

        <div id="offers" className="mt-[48px] max-w-[52rem] scroll-mt-[24px]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-[24px] gap-y-[6px] mb-[14px]">
            <h2 className="text-[22px] leading-[1.2] tracking-[-0.02em] font-bold m-0">Ways to learn with {name}</h2>
            <Link href="/prototype/ways-to-learn" className="inline-flex items-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline">
              What each kind is like <ArrowRight size={15} />
            </Link>
          </div>
          <ul role="list" className="list-none m-0 p-0 border-b border-border">
            {hers.map((service) => (
              <li key={service.kind} className="border-t border-border">
                <ServiceLine service={service} tutorFull={isFull} dateCount={dates.filter((d) => d.kind === service.kind).length} />
              </li>
            ))}
          </ul>
          {isFull && (
            <p className="m-0 mt-[12px] text-[15px] text-muted-foreground">{name} is full for now, so she isn't taking enquiries for lessons or classes.</p>
          )}
        </div>
      </section>

      <section id="dates" className="px-6 md:px-[30px] py-[56px] md:py-[80px] scroll-mt-[24px]">
        <div className="max-w-[1150px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-[16px] mb-[44px]">
            <h2 className="text-[clamp(30px,3.4vw,40px)] leading-[1.1] tracking-[-0.03em] font-bold m-0">Coming up with {name}</h2>
            <Link href="/prototype/sessions" className="inline-flex items-center gap-2 text-[16px] font-semibold underline-offset-4 hover:underline w-fit">
              See what's on <ArrowRight size={16} />
            </Link>
          </div>
          {dates.length === 0 ? (
            <p className="m-0 text-muted-foreground text-[17px]">No classes on the calendar just now.</p>
          ) : (
            <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
              {dates.map((c) => (
                <li key={c.id} className="flex">
                  <ClassCard item={c} showTutor={false} className="w-full" />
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

// One row of "Ways to learn with <name>": the kind (linking to its section
// on Ways to learn), her length and price for one-to-one and pair, how many
// dates are coming up for a dated kind, her note if she wrote one, and for an
// Enquiry kind a pre-filled "Ask about this".
export function ServiceLine({
  service,
  tutorFull,
  dateCount,
  preview = false,
}: {
  service: Service;
  tutorFull: boolean;
  dateCount: number;
  preview?: boolean;
}) {
  const kind = kinds[service.kind];
  const dated = isDatedKind(service.kind);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[180px_minmax(0,1fr)_auto] gap-x-[22px] gap-y-[4px] py-[14px] items-baseline">
      <b className="text-[17px] font-bold">
        {preview ? kind.plural : (
          <Link href={waysToLearnHref(service.kind)} className="underline-offset-4 decoration-2 decoration-foreground/25 underline hover:decoration-foreground">
            {kind.plural}
          </Link>
        )}
      </b>
      <div className="min-w-0 text-[15px] leading-[1.55]">
        <span className="font-semibold">
          {dated
            ? dateCount > 0
              ? (preview ? `${dateCount} coming up` : <a href="#dates" className="underline underline-offset-4">{dateCount} coming up</a>)
              : <span className="text-muted-foreground font-normal">Nothing scheduled just now</span>
            : `${formatLength(service.minutes ?? 60)} · ${formatPrice(service.price ?? null)}${service.price != null ? " a lesson" : ""}`}
        </span>
        {service.note && <span className="block text-muted-foreground">{service.note}</span>}
      </div>
      <div className="text-[15px]">
        {!dated && !preview && (tutorFull ? (
          <span className="text-muted-foreground">Full for now</span>
        ) : (
          <Link href={`/enquire?tutor=${service.tutorSlug}&kind=${service.kind}`} className="inline-flex items-center gap-2 font-semibold underline underline-offset-4 whitespace-nowrap">
            Ask about this <ArrowRight size={14} />
          </Link>
        ))}
      </div>
    </div>
  );
}
