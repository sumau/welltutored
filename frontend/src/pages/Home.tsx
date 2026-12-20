import * as React from "react";
import { useListTutors } from "@/client";
import { Link } from "wouter";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { enquirySteps } from "@/lib/enquiry-steps";
import { EnquiryStepList } from "@/components/EnquiryStepList";
import { ClosingBand, pillButton } from "@/components/PublicPage";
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
      {/* Hero: the headline and tagline across the page, as on What's on,
          then the tutors. "Back to the tutors" links scroll here. */}
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[56px] md:pb-[80px] focus:outline-none" id="tutors" tabIndex={-1} aria-labelledby="home-hero-title">
        <div className="max-w-[1150px] mx-auto">
          <h1 id="home-hero-title" className="display-title m-0" data-testid="hero-title">
            Tutors that girls can look up to.
          </h1>
          <p className="page-lead mt-[20px] mb-0" data-testid="hero-copy">
            <strong>Learn from hand-picked women</strong>{" "}
            who know their subjects,{" "}
            <Link href="/ways-to-learn" className="underline underline-offset-4 decoration-primary hover:text-foreground" data-testid="link-hero-ways-to-learn">in the way that suits you</Link>.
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
            // spaced like the What's on grid.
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
      <section className="section-rule px-6 md:px-[30px] py-[56px] md:py-[80px]" aria-labelledby="home-enquiry-title">
        <div className="max-w-[1150px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-[24px] mb-[40px]">
            <h2 id="home-enquiry-title" className="heading-section m-0">
              How an enquiry works
            </h2>
            <Link
              href="/enquire"
              className={pillButton}
              data-testid="button-home-enquire"
            >
              Make an enquiry
            </Link>
          </div>
          <EnquiryStepList steps={enquirySteps("home")} columns />
        </div>
      </section>

      {/* The other way in, answering What's on's "Rather learn
          one-to-one?" band. */}
      <ClosingBand
        title="Rather learn in a small class?"
        text="Our tutors also run short group courses, workshops and walking-talking mocks, each on a set date with a few places to book."
        action={
          <Link href="/whats-on" className={pillButton} data-testid="button-home-classes">
            See what's on
          </Link>
        }
      />
    </main>
  );
}
