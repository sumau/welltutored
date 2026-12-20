import * as React from "react";
import { useListTutors } from "@/client";
import { Link } from "wouter";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { enquirySteps } from "@/lib/enquiry-steps";
import { EnquiryStepList } from "@/components/EnquiryStepList";
import { ClosingBand, pillButton } from "@/components/PublicPage";
import { TutorTile, withPrototypeFill } from "@/components/TutorTile";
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
  const shownTutors = withPrototypeFill(listedTutors);

  return (
    <main className="flex-1" data-testid="page-home">
      {/* First screen: the hero and the tutor tiles, one screen tall under
          the 82px header. Phone: hero first (also first in the DOM), then a
          grid of up to 3×3 small note tiles. From lg: tiles left, hero right.
          "Back to the tutors" links scroll here. */}
      <section className="px-6 md:px-[30px] py-[20px] lg:py-[24px] min-h-[calc(100svh-82px)] flex items-center focus:outline-none" id="tutors" tabIndex={-1} aria-labelledby="home-hero-title">
        <div className="max-w-[1150px] w-full mx-auto grid gap-[28px] lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:gap-[64px] lg:items-center">
          <div>
            <h1 id="home-hero-title" className="display-title m-0" data-testid="hero-title">
              Tutors that girls can look up to.
            </h1>
            <p className="page-lead mt-[16px] lg:mt-[20px] mb-0" data-testid="hero-copy">
              <strong>Learn from hand-picked women</strong>{" "}
              who know their subjects,{" "}
              <Link href="/ways-to-learn" className="underline underline-offset-4 decoration-primary hover:text-foreground" data-testid="link-hero-ways-to-learn">in the way that suits you</Link>.
            </p>
            <Link href="/enquire" className={`${pillButton.replace("py-3.5", "py-2.5 lg:py-3.5")} mt-[16px] lg:mt-[32px]`} data-testid="button-hero-enquire">
              Make an enquiry
            </Link>
          </div>

          <div className="lg:order-first">
            <h2 className="sr-only">The tutors</h2>
            {tutorsLoading ? (
              <div className="h-0 overflow-hidden">
                <LoadingState variant="tutor-grid" message="Loading tutors..." />
              </div>
            ) : tutorsError ? (
              <ErrorState
                message="We couldn't load the tutor profiles. Please try again."
                onRetry={refetchTutors}
              />
            ) : shownTutors.length === 0 ? (
              <p className="text-[17px] text-muted-foreground m-0" data-testid="tutor-grid-empty">
                No tutors are listed just now. Please check back soon.
              </p>
            ) : (
              // Two columns on phones, so each note has room for her full
              // intake pill and qualification; three from sm, so tablet notes
              // don't stretch into strips. At most nine tutors, never more
              // than 3×3. On phones the later rows may run past the first
              // screen; the hero may not.
              <ul role="list" className="list-none m-0 p-0 grid grid-cols-2 sm:grid-cols-3 gap-x-[12px] gap-y-[18px] lg:gap-x-[12px] lg:gap-y-[24px]" aria-label="The tutors" data-testid="tutor-grid">
                {shownTutors.map((tutor, index) => (
                  <li key={tutor.id} className="deal-in flex" style={{ "--delay": `${index * 60}ms` } as React.CSSProperties}>
                    <TutorTile tutor={tutor} href={`/tutors/${tutor.slug}`} testId={`tutor-card-${tutor.slug}`} index={index} />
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
