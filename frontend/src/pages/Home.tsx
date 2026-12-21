import * as React from "react";
import { useListTutors } from "@/client";
import { Link } from "wouter";
import { ChevronDown } from "lucide-react";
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
  // teaches are offered, so a choice never empties the grid.
  const [subject, setSubject] = React.useState<string | null>(null);
  const subjects = Array.from(new Set(listedTutors.flatMap((t) => subjectsOf(t.slug)))).sort();
  const shownTutors = subject
    ? listedTutors.filter((t) => subjectsOf(t.slug).includes(subject))
    : listedTutors;
  return (
    <main className="flex-1" data-testid="page-home">
      {/* First screen: a split layout. From lg the left column (title,
          lead, subject filter) sticks while the tutor cards scroll past it on
          the right, two per row. Below lg it all stacks, one card per row.
          Then the footer: Home has no other sections, so the column stays
          pinned to the end. "Back to the tutors" links scroll here. */}
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[56px] md:pb-[80px] focus:outline-none" id="tutors" tabIndex={-1} aria-labelledby="home-hero-title">
        <div className="max-w-[1150px] mx-auto grid gap-[40px] lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:gap-[48px] lg:items-start">
          <div className="lg:sticky lg:top-[32px]">
            {/* A step smaller than other pages' titles from lg, so the
                pinned column stays short: 60px at 1366 wide. */}
            <h1 id="home-hero-title" className="display-title lg:text-[clamp(42px,4.4vw,60px)] m-0" data-testid="hero-title">
              Tutors that girls can look up to.
            </h1>
            {/* 16px on phones, so it keeps to two lines from 375 wide. */}
            <p className="page-lead max-sm:text-[16px] mt-[20px] mb-0" data-testid="hero-copy">
              <strong>Learn from hand-picked women</strong>{" "}
              who know their subjects,{" "}
              <Link href="/ways-to-learn" className="underline underline-offset-4 decoration-primary hover:text-foreground" data-testid="link-hero-ways-to-learn">in the way that suits you</Link>.
            </p>

            {/* A native select, so phones open their own picker. 16px text
                stops iOS zooming in when it's tapped. "All subjects" says
                what it is, so the label is for screen readers only. */}
            {subjects.length > 1 && (
              <div className="mt-[28px]" data-testid="subject-filter">
                <label htmlFor="home-subject" className="sr-only">
                  Subject
                </label>
                <div className="relative w-full max-w-[280px]">
                  <select
                    id="home-subject"
                    value={subject ?? ""}
                    onChange={(e) => setSubject(e.target.value || null)}
                    className="appearance-none w-full h-[44px] pl-[18px] pr-[44px] rounded-full border border-border bg-transparent text-[16px] font-semibold text-foreground cursor-pointer hover:border-foreground"
                    data-testid="subject-select"
                  >
                    <option value="">All subjects</option>
                    {subjects.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-[16px] top-1/2 -translate-y-1/2" size={18} strokeWidth={2.5} aria-hidden="true" />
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
                    nameSize="text-[clamp(26px,2vw,27px)]"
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
