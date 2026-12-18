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
import { ClassCard } from "./ClassCard";
import { classById, firstName, hasStarted, kinds, viewClass } from "./fixture";

// PROTOTYPE: booking a place is an Enquiry to the Class's Tutor, laid out
// like /enquire, with the Class filled in. The Tutor confirms the place
// herself. It sends a real enquiry to the local API. Not Found once the Class
// has started, and no form for a full Class.
export default function ClassBook() {
  const { id } = useParams<{ id: string }>();
  const raw = classById(id);
  const { data: tutors, isLoading, error, refetch } = useListTutors({
    query: publicTutorQueryOptions,
    request: publicTutorRequestOptions,
  });

  if (!raw || hasStarted(raw)) {
    return <EmptyPage title="We couldn't find that class" message="It may have started, finished or been taken down. Every upcoming class is on What's on." />;
  }
  if (raw.places === "full") {
    return <EmptyPage title="This class is full" message="There are no places left to ask for. Other dates are on What's on." />;
  }
  if (isLoading) return <LoadingState message="Loading the form..." />;
  if (error) return <ErrorState message="Could not load the form." onRetry={refetch} />;

  const item = viewClass(raw);
  // Local databases sometimes carry edited slugs (maya-shah-test), so match
  // on how the slug starts.
  const tutor = tutors?.find((t) => t.slug === item.tutor.slug) ?? tutors?.find((t) => t.slug.startsWith(item.tutor.slug));
  if (!tutor) {
    return <EmptyPage title="This tutor isn't listed" message="The prototype's tutors come from the local seed data. Run the seed and try again." />;
  }
  const name = firstName(tutor.name);
  const start = parseISO(item.startsAt);
  const when = item.meetings > 1 ? `starting ${format(start, "EEEE d MMMM")}` : `on ${format(start, "EEEE d MMMM")} at ${format(start, "HH:mm")}`;
  const message = `Hi ${name},\nI'd like to book a place on "${item.title}" (${kinds[item.kind].label.toLowerCase()}) ${when}.`;

  const steps = [
    { title: "Send this form", text: `It goes to ${name} with the class filled in. You don't need an account.` },
    { title: `${name} confirms your place`, text: "She replies herself, and tells you how to pay if there's a charge." },
    { title: "She sends the joining link", text: "Before the class, by email." },
  ];

  return (
    <main className="flex-1" data-testid="page-class-book">
      <section className="px-6 md:px-[30px] pt-6 pb-[40px] md:pb-[64px]" aria-labelledby="book-title">
        <div className="max-w-[1150px] mx-auto">
          <Link href={`/prototype/sessions/${item.id}`} className="mb-[32px] md:mb-[36px] inline-flex items-center gap-2 text-[14px] font-medium text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft size={15} /> Back to the class
          </Link>
        </div>
        <div className="max-w-[1150px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-[40px] lg:gap-[64px] items-start">
          <div className="flex flex-col gap-[24px] lg:gap-[16px] lg:self-stretch">
            <h1 id="book-title" className="text-[clamp(34px,4vw,48px)] leading-[1.08] tracking-[-0.03em] font-bold m-0">
              Book a place
            </h1>
            <EnquiryStepList steps={steps} className="lg:gap-[12px] lg:mb-[12px]" />
            <ClassCard item={item} preview className="hidden lg:flex lg:mt-auto max-w-[400px]" />
          </div>

          <div className="paper-sheet p-6 md:p-8">
            {tutor.intake === "full" && (
              <p className="m-0 mb-[20px] text-[14px] leading-[1.5] text-muted-foreground border-b border-dashed border-foreground/30 pb-[14px]">
                Prototype: {name} is full, so as on her enquiry form today she isn't taking enquiries, and this form can't send.
              </p>
            )}
            <EnquiryForm
              tutors={[tutor]}
              initialTutorSlug={tutor.slug}
              initialMessage={message}
              initialSubjectLevel={`${item.level} ${item.subject}`}
              submitLabel={`Ask ${name} for a place`}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
