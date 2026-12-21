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

// PROTOTYPE: each tutor's subjects, hard-coded by slug, so the filter can be
// tried before subjects become a fixed list. Her free-text subject line stays
// the wording on her card. A tutor missing here shows only under "All".
const PROTOTYPE_SUBJECTS: Record<string, string[]> = {
  "maya-shah": ["English"],
  "sophie-williams": ["Maths", "Chemistry"],
  "amina-patel": ["Biology", "Psychology"],
  "clara-montgomery-abernethy": ["History", "Politics"],
  "nora-lewis": ["Physics", "Maths"],
};
const subjectsOf = (slug: string) => PROTOTYPE_SUBJECTS[slug] ?? [];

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

  // One subject at a time; null is "All". Only subjects some listed tutor
  // teaches get a chip, so a choice never empties the grid.
  const [subject, setSubject] = React.useState<string | null>(null);
  const subjects = Array.from(new Set(listedTutors.flatMap((t) => subjectsOf(t.slug)))).sort();
  const shownTutors = subject
    ? listedTutors.filter((t) => subjectsOf(t.slug).includes(subject))
    : listedTutors;
  const chip = (active: boolean) =>
    `inline-flex items-center h-[34px] px-[14px] rounded-full border text-[15px] font-semibold transition-colors ${
      active
        ? "bg-foreground text-background border-foreground"
        : "bg-transparent text-foreground border-border hover:border-foreground"
    }`;

  return (
    <main className="flex-1" data-testid="page-home">
      {/* First screen: a split layout. From lg the left column (title,
          lead, subject filter) sticks while the tutor cards scroll past it on
          the right, two per row. Below lg it all stacks, one card per row.
          "Back to the tutors" links scroll here. */}
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[56px] md:pb-[80px] focus:outline-none" id="tutors" tabIndex={-1} aria-labelledby="home-hero-title">
        <div className="max-w-[1150px] mx-auto grid gap-[40px] lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-[56px] lg:items-start">
          <div className="lg:sticky lg:top-[32px]">
            <h1 id="home-hero-title" className="display-title m-0" data-testid="hero-title">
              Tutors that girls can look up to.
            </h1>
            <p className="page-lead mt-[20px] mb-0" data-testid="hero-copy">
              <strong>Learn from hand-picked women</strong>{" "}
              who know their subjects,{" "}
              <Link href="/ways-to-learn" className="underline underline-offset-4 decoration-primary hover:text-foreground" data-testid="link-hero-ways-to-learn">in the way that suits you</Link>.
            </p>

            {subjects.length > 1 && (
              <div className="mt-[28px]" role="group" aria-labelledby="home-subject-label" data-testid="subject-filter">
                <p id="home-subject-label" className="m-0 mb-[10px] text-[13px] uppercase tracking-wider font-semibold text-muted-foreground">
                  Subject
                </p>
                <div className="flex flex-wrap gap-[8px]">
                  <button type="button" className={chip(subject === null)} aria-pressed={subject === null} onClick={() => setSubject(null)} data-testid="subject-all">
                    All
                  </button>
                  {subjects.map((s) => (
                    <button key={s} type="button" className={chip(subject === s)} aria-pressed={subject === s} onClick={() => setSubject(s)} data-testid={`subject-${s.toLowerCase()}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
          <h2 className="sr-only">The tutors</h2>
          {tutorsLoading ? (
            <div className="md:grid md:grid-cols-2 md:gap-x-[28px] md:gap-y-[44px]">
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
            // One centred column below md, then two: a 2×n grid that scrolls.
            <ul role="list" className="list-none m-0 p-0 pt-[14px] grid grid-cols-1 justify-items-center md:grid-cols-2 gap-x-[28px] gap-y-[44px]" aria-label="The tutors" aria-live="polite" data-testid="tutor-grid">
              {shownTutors.map((tutor, index) => (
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
