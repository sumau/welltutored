import * as React from "react";
import { getGetTutorQueryKey, useGetTutor, useListTutors, useListWaysToLearn } from "@/client";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { EnquiryForm } from "@/components/EnquiryForm";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { TutorCard } from "@/components/TutorCard";
import { EmptyPage } from "@/pages/not-found";
import { SafeguardingNote } from "@/components/SafeguardingNote";
import { enquiryReassurance } from "@/lib/enquiry-steps";
import { PUBLIC_RESOURCES_ENABLED } from "@/lib/features";
import { ServiceCard } from "@/components/ServiceCard";
import {
  descriptionParagraphs,
  isBookable,
  publicServiceState,
  serviceEnquiryMessage,
  serviceEnquirySubject,
  serviceOptionLabel,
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
  // "Ask about this" and "Book a place" add ?service=<id>, and choosing a way
  // to learn on the form rewrites it. The Service is found among her current
  // ones in GET /tutors/{slug}; there's no database link between an Enquiry
  // and a Service.
  const serviceId = Number(search.get("service")) || 0;
  // A Service named in the link on arrival is shown above the form on a
  // phone too. One chosen on the form isn't, so the page doesn't jump.
  const [arrivedServiceId] = React.useState(serviceId);
  const profileQuery = useGetTutor(chosenSlug, {
    query: {
      ...publicTutorQueryOptions,
      enabled: Boolean(chosenSlug),
      queryKey: getGetTutorQueryKey(chosenSlug),
    },
    request: publicTutorRequestOptions,
  });
  const { data: ways, isLoading: waysLoading } = useListWaysToLearn({
    query: { ...publicTutorQueryOptions, enabled: Boolean(chosenSlug) },
    request: publicTutorRequestOptions,
  });
  const [location, navigate] = useLocation();
  // The form says what's chosen; the link follows, replaced so Back still
  // leaves the page.
  const choose = React.useCallback((slug: string, id: number) => {
    if (slug === chosenSlug && id === serviceId) return;
    const params = new URLSearchParams();
    if (slug) params.set("tutor", slug);
    if (slug && id) params.set("service", String(id));
    const query = params.toString();
    navigate(query ? `${location}?${query}` : location, { replace: true });
  }, [chosenSlug, serviceId, location, navigate]);
  const [formDirty, setFormDirty] = React.useState(false);
  const confirmLeave = (event: React.MouseEvent) => {
    if (formDirty && !window.confirm(LEAVE_WARNING)) event.preventDefault();
  };

  // Only on arrival with a Service, so the form starts with it chosen.
  // Changing the tutor or the way to learn later doesn't swap the form out.
  if (isLoading || (serviceId === arrivedServiceId && serviceId && chosenSlug && (profileQuery.isLoading || waysLoading))) {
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
  // Her open Services, the ones that can be asked about or booked. Full,
  // under way and past ones are left out. A stale ?service= (started, ended,
  // full, deleted or not hers) isn't an error: the form starts at Not sure yet.
  const openServices = chosenTutor && profileQuery.data && !waysLoading
    ? profileQuery.data.services.filter((listed) => isBookable(publicServiceState(listed, chosenTutor.intake)))
    : [];
  const service = openServices.find((listed) => listed.id === serviceId);
  const booking = Boolean(service?.startsAt);
  const reassurance = enquiryReassurance(chosenTutor?.firstName, booking);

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
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[40px] md:pb-[64px]" aria-labelledby="enquiry-title">
        <div className="max-w-[1150px] mx-auto">
          {/* Both titles in one cell, the other hidden, so a choice on the
              form never changes its height. */}
          <h1 id="enquiry-title" className="display-title m-0 mb-[40px] md:mb-[56px] grid" data-testid="enquiry-title">
            <span className={`[grid-area:1/1] ${booking ? "" : "invisible"}`} aria-hidden={!booking}>Book a place</span>
            <span className={`[grid-area:1/1] ${booking ? "invisible" : ""}`} aria-hidden={booking}>Make an enquiry</span>
          </h1>
        </div>
        <div className="max-w-[1150px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-[40px] lg:gap-[64px] items-start">
          <div className="flex flex-col gap-[32px]">
            {/* What happens next and how students are kept safe, under the
                title, so they're read before the form. */}
            <div className="flex flex-col gap-[20px] max-w-[420px]" data-testid="enquiry-notes">
              <p className="m-0 text-[17px] leading-[1.55] text-foreground" data-testid="enquiry-reassurance">
                {reassurance.lead}{" "}
                {/* Once she's chosen her name leads to her profile. */}
                {chosenTutor ? (
                  <Link
                    href={`/tutors/${chosenTutor.slug}`}
                    onClick={confirmLeave}
                    className="font-semibold underline underline-offset-4 hover:text-primary-border transition-colors"
                    data-testid="enquiry-tutor-link"
                  >
                    {reassurance.who}
                  </Link>
                ) : (
                  reassurance.who
                )}{" "}
                {reassurance.rest}
              </p>
              <SafeguardingNote />
            </div>
            {chosenTutor && service ? (
              <div className={`${service.id === arrivedServiceId ? "flex" : "hidden lg:flex"} flex-col gap-[18px] max-w-[420px]`}>
                <ServiceCard service={service} tutor={chosenTutor} ways={ways} availability={chosenTutor.availability || undefined} link={false} />
                {/* The long description isn't on the tile anywhere else, so
                    it's here, behind a toggle that starts closed: on a phone
                    the form still follows close after. */}
                {service.description && (
                  <details className="group" data-testid="enquiry-service-description">
                    <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-[6px] text-[15px] font-semibold text-foreground underline-offset-4 hover:underline">
                      {service.startsAt ? "What happens on the day" : "More about this"}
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
            ) : null}
            {/* Her card once she's chosen, so it's clear who the enquiry is
                for, under the notes. It links back to her profile. */}
            {chosenTutor && !service && (
              <TutorCard
                key={chosenTutor.slug}
                tutor={chosenTutor}
                href={`/tutors/${chosenTutor.slug}`}
                onClick={confirmLeave}
                rest="1.5deg"
                className="hidden lg:flex mt-[16px] max-w-[400px] [animation:deal-in_600ms_cubic-bezier(.16,1,.3,1)_backwards]"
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
              tutors={contactableTutors}
              initialTutorSlug={chosenTutor ? chosenSlug : ""}
              initialServiceId={service?.id ?? 0}
              tutorServices={
                chosenTutor && openServices.length
                  ? {
                      tutorSlug: chosenTutor.slug,
                      options: openServices.map((listed) => ({
                        id: listed.id,
                        label: serviceOptionLabel(listed, ways),
                        message: serviceEnquiryMessage(listed, chosenTutor.firstName, ways),
                        subjectLevel: serviceEnquirySubject(listed, ways),
                        booking: Boolean(listed.startsAt),
                      })),
                    }
                  : undefined
              }
              onChoiceChange={choose}
              onDirtyChange={setFormDirty}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
