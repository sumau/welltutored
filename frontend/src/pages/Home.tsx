import * as React from "react";
import { useListTutors } from "@/client";
import { Link } from "wouter";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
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
          Then the footer: Home has no other sections, so the column stays
          pinned to the end. "Back to the tutors" links scroll here. */}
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

            {/* The way to classes, now that Home has no closing band: on
                phones What's on is otherwise hidden in the menu. */}
            <p className="mt-[28px] mb-0 text-[16px] text-muted-foreground">
              Rather a small class?{" "}
              <Link href="/whats-on" className="font-semibold text-foreground underline underline-offset-4 decoration-primary" data-testid="link-home-whats-on">See what's on</Link>
            </p>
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
          {/* Marks the end of the list, and catches anyone whose subject
              isn't there. */}
          {!tutorsLoading && !tutorsError && listedTutors.length > 0 && (
            <p className="mt-[56px] mb-0 text-center text-[17px] text-muted-foreground" data-testid="home-list-end">
              Can't see your subject?{" "}
              <Link href="/enquire" className="font-semibold text-foreground underline underline-offset-4 decoration-primary" data-testid="link-home-ask">Ask us</Link>
            </p>
          )}
          </div>
        </div>
      </section>

    </main>
  );
}
