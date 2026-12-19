import { Link, useParams } from "wouter";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { EmptyPage } from "@/pages/not-found";
import { intakeLabels, intakePillDotClasses } from "@/lib/intake";
import { ServiceCard } from "./ServiceCard";
import { currentServicesFor, firstName, pastServices, services, tutorBySlug, viewService } from "./fixture";

// PROTOTYPE (#182): the top of a tutor's profile with "Learning with <name>"
// under her intro, replacing today's teaching points section of that name: each of her current Services as its own card, the
// same card as What's on without her name, grouped by Way to learn, undated
// first, then dated by start. No "Coming up" section. Under them, Past: her 6
// most recently ended Services, the same grey "Took place" cards as What's on.
export default function TutorOffers() {
  const { slug } = useParams<{ slug: string }>();
  const tutor = tutorBySlug(slug);
  if (!tutor) return <EmptyPage title="We couldn't find that tutor" message="Prototype tutors are the five from the seed data." />;

  const name = firstName(tutor.name);
  const isFull = tutor.intake === "full";
  const current = currentServicesFor(tutor.slug);
  const past = pastServices(services.filter((s) => s.tutorSlug === tutor.slug));

  return (
    <main className="flex-1" data-testid={`page-tutor-offers-${tutor.slug}`}>
      <div className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-6 text-[14px] text-muted-foreground font-medium">
        <Link href="/" className="inline-flex items-center gap-2 hover:text-foreground transition-colors">
          <ArrowLeft size={15} /> All tutors
        </Link>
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

        <div id="offers" className="mt-[48px] scroll-mt-[24px]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-[24px] gap-y-[6px] mb-[36px]">
            <h2 className="text-[22px] leading-[1.2] tracking-[-0.02em] font-bold m-0">Learning with {name}</h2>
            <Link href="/prototype/ways-to-learn" className="inline-flex items-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline">
              What each way to learn is like <ArrowRight size={15} />
            </Link>
          </div>
          <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
            {current.map((service) => (
              <li key={service.id} className="flex">
                <ServiceCard item={viewService(service)} showTutor={false} className="w-full" />
              </li>
            ))}
          </ul>
          {isFull && (
            <p className="m-0 mt-[28px] text-[15px] text-muted-foreground">{name} is full for now, so she isn't taking enquiries for lessons or places.</p>
          )}
        </div>
      </section>

      {past.length > 0 && (
        <section className="max-w-[1210px] mx-auto px-6 md:px-[30px] pb-[56px] md:pb-[72px]" aria-labelledby="past">
          <h2 id="past" className="text-[22px] leading-[1.2] tracking-[-0.02em] font-bold m-0 mb-[6px] pb-[12px] border-b-2 border-foreground/30 text-foreground/70">
            Past
          </h2>
          <p className="m-0 mb-[36px] text-[15px] text-muted-foreground">What {name} has run lately. Most come round again.</p>
          <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
            {past.map((c) => (
              <li key={c.id} className="flex">
                <ServiceCard item={c} showTutor={false} className="w-full" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="max-w-[1150px] mx-auto px-6 md:px-[30px] pb-[56px]">
        <p className="m-0 pt-[18px] border-t border-dashed border-foreground/30 text-[14px] text-muted-foreground">
          Prototype: About, Background and the enquiry ending follow here, as on her profile today. The old "Learning with {name}" teaching points are gone: this section replaces them, and her approach card already says how she teaches. The Session rate row is gone too: her one-to-one price replaces it.
        </p>
      </div>
    </main>
  );
}
