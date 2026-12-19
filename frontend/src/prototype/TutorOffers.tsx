import { Link, useParams } from "wouter";
import * as React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useGetTutor, getGetTutorQueryKey } from "@/client";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { EmptyPage } from "@/pages/not-found";
import { TutorAvailability, TutorBackground, TutorEnquiry, TutorResources } from "@/pages/TutorProfile";
import { intakeLabels, intakePillDotClasses } from "@/lib/intake";
import { publicTutorQueryOptions, publicTutorRequestOptions } from "@/lib/public-tutor-query";
import { ServiceCard } from "./ServiceCard";
import { currentServicesFor, pastServices, services, tutorBySlug, viewService } from "./fixture";

// PROTOTYPE (#182): her whole profile as it would be at launch. The hero, About,
// Background, resources and enquiry ending are today's, loaded from the API.
// Under the hero, "Learning with <name>" shows each of her current Services as
// its own card (the same card as What's on, without her name), grouped by Way
// to learn, undated first, then dated by start, then Past: her 6 most recently
// ended Services as grey "Took place" cards. It replaces today's teaching
// points section of that name, and the Session rate row is gone from About.
// The Services come from the fixture.

export default function TutorOffers() {
  const { slug } = useParams<{ slug: string }>();
  const { data: tutor, isLoading, error, refetch } = useGetTutor(slug as string, {
    query: { ...publicTutorQueryOptions, enabled: !!slug, queryKey: getGetTutorQueryKey(slug as string) },
    request: publicTutorRequestOptions,
  });

  if (!tutorBySlug(slug)) return <EmptyPage title="We couldn't find that tutor" message="Prototype tutors are the five from the seed data." />;
  if (isLoading) return <LoadingState message="Loading profile..." />;
  if (error || !tutor) return <ErrorState message="Could not load this tutor's profile." onRetry={refetch} />;

  const name = tutor.name.split(" ")[0];
  const isFull = tutor.intake === "full";
  // The fixture is keyed by the URL's slug: a local tutor may have been renamed.
  const current = currentServicesFor(slug);
  const past = pastServices(services.filter((s) => s.tutorSlug === slug));
  const cardGrid = "list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]";

  return (
    <main className="flex-1" data-testid={`page-tutor-offers-${tutor.slug}`}>
      <div className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-6 text-[14px] text-muted-foreground font-medium">
        <Link href="/" className="inline-flex items-center gap-2 hover:text-foreground transition-colors">
          <ArrowLeft size={15} /> All tutors
        </Link>
      </div>

      {/* Hero, as today: who she is, beside her approach on a note card in her tint */}
      <section className="max-w-[1210px] mx-auto px-6 md:px-[30px] pt-[36px] md:pt-[56px] pb-[56px] md:pb-[72px] grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-[40px] lg:gap-[56px] items-center">
        <div>
          <h1 className="font-serif text-[clamp(44px,5vw,68px)] leading-[1.02] mb-[10px]">{tutor.name}</h1>
          <p className="text-[19px] font-semibold mb-[18px]">{tutor.subject}</p>
          <p className="flex items-center gap-[8px] text-[15px] font-semibold text-foreground m-0 mb-[22px]">
            <span className={`w-[9px] h-[9px] rounded-full ${intakePillDotClasses[tutor.intake]}`} aria-hidden="true" />
            {intakeLabels[tutor.intake]}
          </p>
          <p className="max-w-[36em] text-muted-foreground text-[18px] leading-[1.6] m-0">{tutor.profileSummary}</p>
          {!isFull && (
            <Link href={`/enquire?tutor=${tutor.slug}`} className="mt-[28px] rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors inline-flex w-fit">
              Ask about lessons with {name}
            </Link>
          )}
        </div>
        <figure
          className="note-card w-full max-w-[460px] lg:justify-self-center m-0 px-[26px] md:px-[34px] pt-[24px] md:pt-[30px] pb-[24px] md:pb-[30px]"
          style={{ "--tint": tutor.tint, "--rest": "1.5deg" } as React.CSSProperties}
        >
          <figcaption className="note-card-head text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold pb-[12px]">
            {name}'s approach
          </figcaption>
          <blockquote className="note-card-body text-[20px] md:text-[22px] [--rule:34px] m-0">{tutor.teachingIntro}</blockquote>
        </figure>
      </section>

      {/* New: Learning with <name>, one card per current Service */}
      <section id="offers" className="max-w-[1210px] mx-auto px-6 md:px-[30px] pb-[56px] md:pb-[72px]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-[24px] gap-y-[6px] mb-[36px]">
          <h2 className="font-serif text-[clamp(30px,3.4vw,40px)] leading-[1.1] m-0">Learning with {name}</h2>
          <Link href="/prototype/ways-to-learn" className="inline-flex items-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline">
            What each way to learn is like <ArrowRight size={15} />
          </Link>
        </div>
        <ul role="list" className={cardGrid}>
          {current.map((service) => (
            <li key={service.id} className="flex">
              <ServiceCard item={viewService(service)} showTutor={false} className="w-full" />
            </li>
          ))}
        </ul>
        {isFull && (
          <p className="m-0 mt-[28px] text-[15px] text-muted-foreground">{name} is full for now, so she isn't taking enquiries for lessons or places.</p>
        )}
      </section>

      {past.length > 0 && (
        <section className="max-w-[1210px] mx-auto px-6 md:px-[30px] pb-[56px] md:pb-[72px]" aria-labelledby="past">
          <h2 id="past" className="text-[22px] leading-[1.2] tracking-[-0.02em] font-bold m-0 mb-[6px] pb-[12px] border-b-2 border-foreground/30 text-foreground/70">
            Past
          </h2>
          <p className="m-0 mb-[36px] text-[15px] text-muted-foreground">What {name} has run lately. Most come round again.</p>
          <ul role="list" className={cardGrid}>
            {past.map((c) => (
              <li key={c.id} className="flex">
                <ServiceCard item={c} showTutor={false} className="w-full" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* About, as today but without the Session rate row */}
      <section className="px-6 md:px-[30px] max-w-[1210px] mx-auto mb-[64px]" id="about">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[40px] md:gap-[86px]">
          <div>
            <h2 className="font-serif text-[clamp(30px,3.4vw,40px)] leading-[1.1] mb-[18px]">About {name}</h2>
            <div className="text-muted-foreground text-[17px] leading-[1.7] max-w-[34em] space-y-4 whitespace-pre-wrap">{tutor.bio}</div>
          </div>
          <div>
            <div className="border-t border-border mt-2 md:mt-[6px]">
              <div className="grid grid-cols-[130px_1fr] gap-[22px] py-[17px] border-b border-border text-[15px] leading-[1.55]">
                <b className="font-semibold text-foreground">University</b>
                <span className="text-muted-foreground">{tutor.university}</span>
              </div>
              <div className="grid grid-cols-[130px_1fr] gap-[22px] py-[17px] border-b border-border text-[15px] leading-[1.55]">
                <b className="font-semibold text-foreground">Qualification</b>
                <span className="text-muted-foreground">{tutor.qualification}</span>
              </div>
              {tutor.support && (
                <div className="grid grid-cols-[130px_1fr] gap-[22px] py-[17px] border-b border-border text-[15px] leading-[1.55]">
                  <b className="font-semibold text-foreground">Support</b>
                  <span className="text-muted-foreground">{tutor.support}</span>
                </div>
              )}
              <TutorAvailability tutor={tutor} />
            </div>
          </div>
        </div>
      </section>

      <TutorBackground tutor={tutor} />
      <TutorResources tutor={tutor} />
      <TutorEnquiry tutor={tutor} />
    </main>
  );
}
