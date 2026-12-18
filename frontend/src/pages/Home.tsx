import * as React from "react";
import { useListTutors } from "@/client";
import { Link } from "wouter";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { SafeguardingNote } from "@/components/SafeguardingNote";
import { enquirySteps } from "@/lib/enquiry-steps";
import { CARD_REST, TutorCard } from "@/components/TutorCard";
import { scrollToTutors } from "@/lib/scroll-to-tutors";
import {
  publicTutorQueryOptions,
  publicTutorRequestOptions,
} from "@/lib/public-tutor-query";

export default function Home() {
  const { data: tutors, isLoading: tutorsLoading, error: tutorsError, refetch: refetchTutors } = useListTutors({
    query: publicTutorQueryOptions,
    request: publicTutorRequestOptions,
  });

  // A link to `/#tutors`, from before the tutors became the hero, still lands
  // on them. Scroll once they have loaded, so the page has its full height.
  React.useEffect(() => {
    if (tutorsLoading || window.location.hash !== "#tutors") return;
    scrollToTutors("auto");
  }, [tutorsLoading]);

  // Tutors who can't take anyone new come last.
  const listedTutors = [...(tutors || [])].sort(
    (a, b) => Number(a.intake === "full") - Number(b.intake === "full"),
  );

  return (
    <main className="flex-1" data-testid="page-home">
      {/* Hero: the headline and tagline across the page, as on Classes and
          mocks, then the tutors under a ruled heading. "Back to the tutors"
          links scroll here. */}
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[56px] md:pb-[80px] focus:outline-none" id="tutors" tabIndex={-1} aria-labelledby="home-hero-title">
        <div className="max-w-[1150px] mx-auto">
          <h1 id="home-hero-title" className="text-[clamp(42px,5.2vw,72px)] leading-[0.95] tracking-[-0.04em] font-bold m-0 [text-wrap:balance]" data-testid="hero-title">
            Tutors to look up to.
          </h1>
          <p className="text-[18px] leading-[1.5] mt-[20px] mb-0 max-w-[40rem] text-foreground/80 [text-wrap:pretty]" data-testid="hero-copy">
            <strong className="font-semibold text-foreground">Tutoring to help young women do well and grow,</strong>{" "}
            from a hand-picked group of women who know their subjects and how to teach them.
          </p>

          <h2 className="sr-only">The tutors</h2>
          <div className="mt-[48px]">
          {tutorsLoading ? (
            <div className="md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-x-[28px] md:gap-y-[44px]">
              <LoadingState variant="tutor-grid" message="Loading tutors..." />
            </div>
          ) : tutorsError ? (
            <ErrorState
              message="We couldn't load the tutor profiles. Please try again."
              onRetry={refetchTutors}
            />
          ) : listedTutors.length === 0 ? (
            <p className="text-[17px] text-muted-foreground m-0" data-testid="tutor-grid-empty">
              No tutors are listed just now. Please check back soon.
            </p>
          ) : (
            // One centred column below md, then two, then three from lg,
            // spaced like the Classes and mocks grid.
            <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 justify-items-center md:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]" aria-label="The tutors" data-testid="tutor-grid">
              {listedTutors.map((tutor, index) => (
                <li key={tutor.id} className="deal-in flex w-full sm:max-w-[440px] md:max-w-none" style={{ "--delay": `${index * 90}ms` } as React.CSSProperties}>
                  <TutorCard
                    tutor={tutor}
                    rest={CARD_REST[index % CARD_REST.length]}
                    href={`/tutors/${tutor.slug}`}
                    className="w-full"
                    testId={`tutor-card-${tutor.slug}`}
                  />
                </li>
              ))}
            </ul>
          )}
          </div>
        </div>
      </section>

      {/* How an enquiry works */}
      <section className="px-6 md:px-[30px] py-[56px] md:py-[80px] border-t border-border" aria-labelledby="home-enquiry-title">
        <div className="max-w-[1150px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-[24px] mb-[40px]">
            <h2 id="home-enquiry-title" className="text-[clamp(32px,4vw,48px)] leading-[1.05] tracking-[-0.03em] font-bold m-0">
              How an enquiry works
            </h2>
            <Link
              href="/enquire"
              className="rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors inline-flex w-fit"
              data-testid="button-home-enquire"
            >
              Make an enquiry
            </Link>
          </div>
          <ol className="list-none p-0 m-0 grid grid-cols-1 md:grid-cols-3 gap-[28px] md:gap-[40px]">
            {enquirySteps("home").map(({ title, text }, index) => (
              <li key={title} className="border-t-2 border-foreground pt-[18px]">
                <span className="block text-[15px] text-muted-foreground mb-[6px]">Step {index + 1}</span>
                <b className="block text-[20px] font-semibold mb-[6px]">{title}</b>
                <span className="text-muted-foreground text-[16px] leading-[1.55]">{text}</span>
              </li>
            ))}
          </ol>
          <SafeguardingNote className="mt-[40px]" />
        </div>
      </section>

      {/* The other way in, answering Classes and mocks' "Rather learn
          one-to-one?" band. */}
      <section className="px-6 md:px-[30px] py-[56px] md:py-[80px] border-t border-border" aria-labelledby="home-classes-title">
        <div className="max-w-[1150px] mx-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-end gap-x-[24px] gap-y-[18px]">
          <h2 id="home-classes-title" className="text-[clamp(32px,4vw,48px)] leading-[1.05] tracking-[-0.03em] font-bold m-0">
            Rather learn in a small class?
          </h2>
          <p className="m-0 md:row-start-2 max-w-[40em] text-muted-foreground text-[17px] leading-[1.6]">
            Our tutors also run small classes, workshops and walking-talking mocks, each on a set date with a few places to book.
          </p>
          <Link href="/prototype/sessions" className="md:col-start-2 md:row-start-1 rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors inline-flex w-fit" data-testid="button-home-classes">
            See classes and mocks
          </Link>
        </div>
      </section>
    </main>
  );
}
