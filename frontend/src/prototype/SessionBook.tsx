import * as React from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft } from "lucide-react";
import { format, parseISO } from "date-fns";
import { useListTutors } from "@/client";
import { EnquiryForm } from "@/components/EnquiryForm";
import { EnquiryStepList } from "@/components/EnquiryStepList";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { EmptyPage } from "@/pages/not-found";
import { publicTutorQueryOptions, publicTutorRequestOptions } from "@/lib/public-tutor-query";
import { SessionCard } from "./SessionCard";
import { firstName, kindLabel, sessions, viewSession } from "./fixture";

// PROTOTYPE: booking a place is an Enquiry to the Session's Tutor, laid out
// like /enquire, with the Session filled in. The Tutor confirms the place
// herself. It sends a real enquiry to the local API.
export default function SessionBook() {
  const { id } = useParams<{ id: string }>();
  const raw = sessions.find((s) => s.id === id);
  const { data: tutors, isLoading, error, refetch } = useListTutors({
    query: publicTutorQueryOptions,
    request: publicTutorRequestOptions,
  });

  if (!raw) {
    return <EmptyPage title="We couldn't find that session" message="It may have finished or been taken down. Every upcoming session is on the sessions page." />;
  }
  if (isLoading) return <LoadingState message="Loading the form..." />;
  if (error) return <ErrorState message="Could not load the form." onRetry={refetch} />;

  const session = viewSession(raw);
  const { offering } = session;
  // Local databases sometimes carry edited slugs (maya-shah-test), so match
  // on how the slug starts.
  const tutor = tutors?.find((t) => t.slug === session.tutor.slug) ?? tutors?.find((t) => t.slug.startsWith(session.tutor.slug));
  if (!tutor) {
    return <EmptyPage title="This tutor isn't listed" message="The prototype's tutors come from the local seed data. Run the seed and try again." />;
  }
  const name = firstName(tutor.name);
  const start = parseISO(session.startsAt);
  const message = `Hi ${name},\nI'd like to book a place on "${offering.title}" (${kindLabel(offering).toLowerCase()}) on ${format(start, "EEEE d MMMM")} at ${format(start, "HH:mm")}.`;
  const subjectLevel = offering.level.includes("&") ? offering.subject : `${offering.level} ${offering.subject}`;

  const steps = [
    { title: "Send this form", text: `It goes to ${name} with the session filled in. You don't need an account.` },
    { title: `${name} confirms your place`, text: "She replies herself, and tells you how to pay if there's a charge." },
    { title: "She sends the joining link", text: "Before the session, by email." },
  ];

  return (
    <main className="flex-1" data-testid="page-session-book">
      <section className="px-6 md:px-[30px] pt-6 pb-[40px] md:pb-[64px]" aria-labelledby="book-title">
        <div className="max-w-[1150px] mx-auto">
          <Link href={`/prototype/sessions/${session.id}`} className="mb-[32px] md:mb-[36px] inline-flex items-center gap-2 text-[14px] font-medium text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft size={15} /> Back to the session
          </Link>
        </div>
        <div className="max-w-[1150px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-[40px] lg:gap-[64px] items-start">
          <div className="flex flex-col gap-[24px] lg:gap-[16px] lg:self-stretch">
            <h1 id="book-title" className="text-[clamp(34px,4vw,48px)] leading-[1.08] tracking-[-0.03em] font-bold m-0">
              Book a place
            </h1>
            <EnquiryStepList steps={steps} className="lg:gap-[12px] lg:mb-[12px]" />
            <SessionCard session={session} rest="1.5deg" showTutor className="hidden lg:flex lg:mt-auto max-w-[400px]" />
          </div>

          <div className="paper-sheet p-6 md:p-8">
            {tutor.intake === "full" && (
              <p className="m-0 mb-[20px] text-[14px] leading-[1.5] text-muted-foreground border-b border-dashed border-foreground/30 pb-[14px]">
                Prototype: {name} is full, and the API turns away enquiries to a full tutor, so this form can't send yet.
                Booking through enquiries needs that rule to allow Session requests.
              </p>
            )}
            <EnquiryForm
              tutors={[tutor]}
              initialTutorSlug={tutor.slug}
              initialMessage={message}
              initialSubjectLevel={subjectLevel}
              submitLabel={`Ask ${name} for a place`}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
