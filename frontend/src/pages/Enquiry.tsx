import * as React from "react";
import { useListTutors } from "@/client";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { EnquiryForm } from "@/components/EnquiryForm";
import { enquiryMessage, serviceById, titleOf, tutorBySlug, viewService } from "@/prototype/fixture";
import { ServiceSummary } from "@/prototype/ServiceSummary";
import { EnquiryStepList } from "@/components/EnquiryStepList";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { TutorCard } from "@/components/TutorCard";
import { EmptyPage } from "@/pages/not-found";
import { enquirySteps } from "@/lib/enquiry-steps";
import { PUBLIC_RESOURCES_ENABLED } from "@/lib/features";
import {
  publicTutorQueryOptions,
  publicTutorRequestOptions,
} from "@/lib/public-tutor-query";

const LEAVE_WARNING = "Leave this page? Your enquiry won't be sent.";

export default function Enquiry() {
  const {
    data: tutors,
    isLoading,
    error,
    refetch,
  } = useListTutors({
    query: publicTutorQueryOptions,
    request: publicTutorRequestOptions,
  });
  // The link names the chosen tutor: one from her profile starts with her
  // chosen, and choosing in the form rewrites it in place, so a reload or a
  // copied link keeps her and Back still leaves the page.
  const search = new URLSearchParams(useSearch());
  const chosenSlug = search.get("tutor") ?? "";
  // PROTOTYPE (#182): "Ask about this" and "Book a place" add ?service=, so
  // the message names the Service and its dates, a compact summary of it
  // takes the place of the steps and her card, and the form leaves out the
  // tutor and subject, which come from the Service. There's no database link
  // to the Service.
  const chosenService = serviceById(search.get("service") ?? "");
  const [location, navigate] = useLocation();
  const chooseTutor = React.useCallback((slug: string) => {
    if (slug === chosenSlug) return;
    // PROTOTYPE: keep ?service= while the tutor stays the Service's.
    const keep = chosenService && slug.startsWith(chosenService.tutorSlug) ? `&service=${chosenService.id}` : "";
    navigate(slug ? `${location}?tutor=${encodeURIComponent(slug)}${keep}` : location, { replace: true });
  }, [chosenSlug, chosenService, location, navigate]);
  const [formDirty, setFormDirty] = React.useState(false);

  if (isLoading) return <LoadingState message="Loading enquiry form..." />;
  if (error) {
    return (
      <ErrorState
        message="Could not load the available tutors."
        onRetry={refetch}
      />
    );
  }

  const contactableTutors = tutors?.filter((tutor) => tutor.intake !== "full") ?? [];
  // PROTOTYPE: local databases sometimes carry edited slugs (maya-shah-test),
  // so a prototype Service link also matches on how the slug starts.
  const chosenTutor = contactableTutors.find((tutor) => tutor.slug === chosenSlug)
    ?? (chosenService ? contactableTutors.find((tutor) => tutor.slug.startsWith(chosenSlug)) : undefined);
  const service = chosenService && chosenSlug.startsWith(chosenService.tutorSlug) ? chosenService : undefined;

  // Not an error: every tutor is full for now.
  if (!contactableTutors.length) {
    return (
      <EmptyPage
        title="Every tutor is full for now"
        message="None of the tutors can take a new student at the moment. Their profiles show who they are and how they teach."
        testId="enquiry-all-full"
      />
    );
  }

  return (
    <main className="flex-1" data-testid="page-enquiry">
      {/* Like a profile's enquiry section: the heading and steps on the left,
          the form level with the heading on the right. */}
      <section className="px-6 md:px-[30px] pt-6 pb-[40px] md:pb-[64px]" aria-labelledby="enquiry-title">
        <div className="max-w-[1150px] mx-auto">
          <Link href="/" className="mb-[32px] md:mb-[36px] inline-flex items-center gap-2 rounded-full text-[14px] font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="enquiry-back-link">
            <ArrowLeft size={15} /> All tutors
          </Link>
        </div>
        <div className="max-w-[1150px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-[40px] lg:gap-[64px] items-start">
          <div className="flex flex-col gap-[24px] lg:gap-[16px] lg:self-stretch">
            <h1
              id="enquiry-title"
              className="font-serif text-[clamp(34px,4vw,48px)] leading-[1.08] m-0"
              data-testid="enquiry-title"
            >
              {/* PROTOTYPE (#182): a dated Service is booked, matching the
                  "Book a place" link and the message. */}
              {chosenTutor && service?.startsAt ? "Book a place" : "Make an enquiry"}
            </h1>
            {chosenTutor && service ? (
              <div className="flex flex-col gap-[18px] max-w-[420px] lg:mt-[14px]">
                <ServiceSummary item={viewService(service)} availability={chosenTutor.availability || tutorBySlug(service.tutorSlug)?.availability} />
                <Link href={`/prototype/tutors/${service.tutorSlug}`} className="inline-flex items-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline w-fit">
                  More about {chosenTutor.firstName} <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <EnquiryStepList steps={enquirySteps("enquire", chosenTutor?.firstName)} className="lg:gap-[12px] lg:mb-[12px]" />
            )}
            {/* Her card once she's chosen, so it's clear who the enquiry is
                for, its foot level with the form's. It links back to her profile. */}
            {chosenTutor && !service && (
              <TutorCard
                key={chosenTutor.slug}
                tutor={chosenTutor}
                href={`/tutors/${chosenTutor.slug}`}
                onClick={(event) => {
                  if (formDirty && !window.confirm(LEAVE_WARNING)) event.preventDefault();
                }}
                rest="1.5deg"
                className="hidden lg:flex lg:mt-auto max-w-[400px] [animation:deal-in_600ms_cubic-bezier(.16,1,.3,1)_backwards]"
                testId="enquiry-tutor-card"
              />
            )}
            {PUBLIC_RESOURCES_ENABLED && (
              <Link
                href="/resources"
                className="inline-flex items-center gap-2 text-[15px] font-semibold text-foreground underline-offset-4 hover:underline"
                data-testid="enquiry-resources-link"
              >
                Read our subject resources <ArrowRight size={14} />
              </Link>
            )}
          </div>

          <div className="paper-sheet p-6 md:p-8">
            <EnquiryForm
              tutors={contactableTutors}
              initialTutorSlug={chosenTutor ? chosenTutor.slug : ""}
              onTutorChange={chooseTutor}
              onDirtyChange={setFormDirty}
              initialMessage={chosenTutor && service ? enquiryMessage(service, chosenTutor.firstName) : undefined}
              initialSubjectLevel={chosenTutor && service ? [service.level, service.subject].filter(Boolean).join(" ") || titleOf(service) : undefined}
              lockTutorAndSubject={Boolean(chosenTutor && service)}
              submitLabel={chosenTutor && service?.startsAt ? "Book a place" : undefined}
              successMessage={chosenTutor && service?.startsAt ? `${chosenTutor.firstName} will confirm your place by email.` : undefined}
              successTitle={chosenTutor && service?.startsAt ? `Request sent to ${chosenTutor.firstName}` : undefined}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
