import * as React from "react";
import { getGetTutorQueryKey, useGetTutor, useListTutors, useListWaysToLearn } from "@/client";
import { ArrowRight } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { EnquiryForm } from "@/components/EnquiryForm";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { TutorCard } from "@/components/TutorCard";
import { EmptyPage } from "@/pages/not-found";
import { BackLink } from "@/components/PublicPage";
import { SafeguardingNote } from "@/components/SafeguardingNote";
import { enquiryReassurance } from "@/lib/enquiry-steps";
import { PUBLIC_RESOURCES_ENABLED } from "@/lib/features";
import { ServiceSummary } from "@/components/ServiceSummary";
import {
  isBookable,
  publicServiceState,
  serviceEnquiryMessage,
  serviceEnquirySubject,
} from "@/lib/services";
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
  // "Ask about this" and "Book a place" add ?service=<id>. The Service is
  // found among her current ones in GET /tutors/{slug}; there's no database
  // link between an Enquiry and a Service.
  const serviceId = Number(search.get("service")) || 0;
  const profileQuery = useGetTutor(chosenSlug, {
    query: {
      ...publicTutorQueryOptions,
      enabled: Boolean(serviceId && chosenSlug),
      queryKey: getGetTutorQueryKey(chosenSlug),
    },
    request: publicTutorRequestOptions,
  });
  const { data: ways } = useListWaysToLearn({
    query: { ...publicTutorQueryOptions, enabled: Boolean(serviceId) },
    request: publicTutorRequestOptions,
  });
  const [location, navigate] = useLocation();
  const chooseTutor = React.useCallback((slug: string) => {
    if (slug === chosenSlug) return;
    navigate(slug ? `${location}?tutor=${encodeURIComponent(slug)}` : location, { replace: true });
  }, [chosenSlug, location, navigate]);
  const [formDirty, setFormDirty] = React.useState(false);

  if (isLoading || (serviceId && chosenSlug && profileQuery.isLoading)) {
    return <LoadingState message="Loading enquiry form..." />;
  }
  if (error) {
    return (
      <ErrorState
        message="Could not load the available tutors."
        onRetry={refetch}
      />
    );
  }

  const contactableTutors = tutors?.filter((tutor) => tutor.intake !== "full") ?? [];
  const chosenTutor = contactableTutors.find((tutor) => tutor.slug === chosenSlug);
  // A stale link (started, ended, full, deleted or not hers) isn't an error:
  // it's the plain form with her chosen, as ?tutor= alone gives.
  const listed = chosenTutor && profileQuery.data?.services.find((service) => service.id === serviceId);
  const service = listed && isBookable(publicServiceState(listed, chosenTutor.intake)) ? listed : undefined;
  const booking = Boolean(service?.startsAt);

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
      {/* The page opening across the top, as on every public page, then
          what happens next, then the Service or her card, on the left and the form on the right. */}
      <section className="px-6 md:px-[30px] pt-6 pb-[40px] md:pb-[64px]" aria-labelledby="enquiry-title">
        <div className="max-w-[1150px] mx-auto">
          <BackLink testId="enquiry-back-link" />
          <h1 id="enquiry-title" className="display-title m-0 mt-[28px] md:mt-[48px] mb-[40px] md:mb-[56px]" data-testid="enquiry-title">
            {booking ? "Book a place" : "Make an enquiry"}
          </h1>
        </div>
        <div className="max-w-[1150px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-[40px] lg:gap-[64px] items-start">
          <div className="flex flex-col gap-[32px] lg:self-stretch">
            {/* What happens next and how students are kept safe, under the
                title, so they're read before the form. */}
            <div className="flex flex-col gap-[20px] max-w-[420px]" data-testid="enquiry-notes">
              <p className="m-0 text-[17px] leading-[1.55] text-foreground" data-testid="enquiry-reassurance">
                {enquiryReassurance(chosenTutor?.firstName, booking)}
              </p>
              <SafeguardingNote />
            </div>
            {chosenTutor && service ? (
              <div className="flex flex-col gap-[18px] max-w-[420px]">
                <ServiceSummary service={service} tutor={chosenTutor} ways={ways} />
                <Link
                  href={`/tutors/${chosenTutor.slug}`}
                  onClick={(event) => {
                    if (formDirty && !window.confirm(LEAVE_WARNING)) event.preventDefault();
                  }}
                  className="inline-flex items-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline w-fit"
                  data-testid="enquiry-more-about-tutor"
                >
                  More about {chosenTutor.firstName} <ArrowRight size={14} />
                </Link>
              </div>
            ) : null}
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

          <div>
            <EnquiryForm
              key={service?.id ?? "plain"}
              tutors={contactableTutors}
              initialTutorSlug={chosenTutor ? chosenSlug : ""}
              onTutorChange={chooseTutor}
              onDirtyChange={setFormDirty}
              service={
                chosenTutor && service
                  ? {
                      message: serviceEnquiryMessage(service, chosenTutor.firstName, ways),
                      subjectLevel: serviceEnquirySubject(service, ways),
                      booking,
                    }
                  : undefined
              }
            />
          </div>
        </div>
      </section>
    </main>
  );
}
