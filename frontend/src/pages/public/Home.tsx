import * as React from "react";
import { useListTutors } from "@/client";
import { Link } from "wouter";
import { ArrowDown } from "lucide-react";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { enquirySteps } from "@/lib/enquiry-steps";
import { EnquiryStepList } from "@/components/EnquiryStepList";
import { ClosingBand, pillButton } from "@/components/PublicPage";
import { HOME_CARD_REST, TutorCard } from "@/components/TutorCard";
import { SubjectFilter } from "@/components/SubjectFilter";
import { scrollToTutors } from "@/lib/scroll-to-tutors";
import { useSubjectFilter } from "@/lib/subject-filter";
import { publicTutorQueryOptions, publicTutorRequestOptions } from "@/lib/public-tutor-query";

export default function Home() {
  const {
    data: tutors,
    isLoading: tutorsLoading,
    error: tutorsError,
    refetch: refetchTutors,
  } = useListTutors({
    query: publicTutorQueryOptions,
    request: publicTutorRequestOptions,
  });

  // A link to `/#tutors`, from before the tutors became the hero, still lands
  // on them. Scroll once they have loaded, so the page has its full height.
  React.useEffect(() => {
    if (tutorsLoading || window.location.hash !== "#tutors") return;
    scrollToTutors("auto");
  }, [tutorsLoading]);

  const { offered, subject, chooseSubject, matching } = useSubjectFilter(tutors ?? []);
  // The cards are dealt onto the page once: not again as the filter brings them back.
  const [dealt, setDealt] = React.useState(false);

  // Tutors who can't take anyone new come last.
  const listedTutors = [...matching].sort(
    (a, b) => Number(a.intake === "full") - Number(b.intake === "full"),
  );

  return (
    <main className="flex-1" data-testid="page-home">
      {/* Hero: left-aligned, then the tutors. From 1210px it splits: the
          headline on the left, the tagline and dropdown in a 320px column on
          the right, level with its foot. Narrower, the three stack. "Back to
          the tutors" links scroll here. */}
      <section
        className="px-6 md:px-[30px] pt-[40px] md:pt-[88px] pb-[72px] md:pb-[120px] focus:outline-none"
        id="tutors"
        tabIndex={-1}
        aria-labelledby="home-hero-title"
      >
        <div className="max-w-[1150px] mx-auto">
          <div className="min-[1210px]:grid min-[1210px]:grid-cols-[1fr_320px] min-[1210px]:gap-x-[48px] min-[1210px]:items-end">
            {/* The width, not a <br>, breaks the headline after "girls". */}
            <h1
              id="home-hero-title"
              className="display-title m-0 max-w-[8em]"
              data-testid="hero-title"
            >
              Tutors that girls can look up to.
            </h1>
            <div className="mt-[24px] min-[1210px]:mt-0">
              <p className="page-lead m-0" data-testid="hero-copy">
                <strong>Learn from hand-picked women</strong>{" "}
                <span className="whitespace-nowrap">who know their subjects,</span>{" "}
                <Link
                  href="/ways-to-learn"
                  className="whitespace-nowrap underline underline-offset-4 decoration-primary hover:text-foreground"
                  data-testid="link-hero-ways-to-learn"
                >
                  in the way that suits you
                </Link>
                .
              </p>

              <h2 className="sr-only">The tutors</h2>
              {/* While the tutors load, a gap as tall as the dropdown keeps the cards from moving. */}
              {tutorsLoading ? (
                <div className="mt-[28px] h-[46px]" aria-hidden="true" />
              ) : (
                <SubjectFilter
                  offered={offered}
                  subject={subject}
                  onChoose={(choice) => {
                    setDealt(true);
                    chooseSubject(choice);
                  }}
                  status={`${listedTutors.length} ${listedTutors.length === 1 ? "tutor" : "tutors"} shown.`}
                  widthClassName="md:max-w-[320px]"
                  className="mt-[28px]"
                />
              )}
              {/* On a phone the steps are far below the cards, so offer a way straight there. */}
              <a
                href="#home-enquiry"
                className="md:hidden inline-flex items-center gap-[6px] min-h-[44px] mt-[12px] text-[16px] font-semibold text-foreground underline underline-offset-4 decoration-primary"
                data-testid="link-hero-enquiry-steps"
              >
                How an enquiry works <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="mt-[44px] md:mt-[56px]">
            {tutorsLoading ? (
              <div className="md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-x-[40px] md:gap-y-[64px]">
                <LoadingState variant="tutor-grid" message="Loading tutors..." />
              </div>
            ) : tutorsError ? (
              <ErrorState
                message="We couldn't load the tutor profiles. Please try again."
                onRetry={refetchTutors}
              />
            ) : listedTutors.length === 0 ? (
              <p
                className="text-[17px] text-muted-foreground m-0 text-center"
                data-testid="tutor-grid-empty"
              >
                No tutors are listed just now. Please check back soon.
              </p>
            ) : (
              // One column below md, then two, then three from lg. A short last
              // row starts at the left, under the left-aligned headline. Cards
              // in a row line up at the top and end where their words do.
              <ul
                role="list"
                className="list-none m-0 p-0 flex flex-wrap items-start justify-start gap-x-[40px] gap-y-[56px] md:gap-y-[64px]"
                aria-label="The tutors"
                data-testid="tutor-grid"
              >
                {listedTutors.map((tutor, index) => (
                  <li
                    key={tutor.id}
                    className={`${dealt ? "" : "deal-in "}flex w-full max-w-[440px] md:max-w-none md:w-[calc((100%-40px)/2)] lg:w-[calc((100%-80px)/3)]`}
                    style={{ "--delay": `${index * 90}ms` } as React.CSSProperties}
                  >
                    <TutorCard
                      tutor={tutor}
                      rest={HOME_CARD_REST[index % HOME_CARD_REST.length]}
                      href={`/tutors/${tutor.slug}`}
                      className="w-full"
                      showIcons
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
      <section
        className="section-rule px-6 md:px-[30px] py-[72px] md:py-[120px] focus:outline-none"
        id="home-enquiry"
        tabIndex={-1}
        aria-labelledby="home-enquiry-title"
      >
        <div className="max-w-[1150px] mx-auto text-center">
          <h2 id="home-enquiry-title" className="heading-section m-0">
            How an enquiry works
          </h2>
          <EnquiryStepList steps={enquirySteps()} columns className="mt-[48px] md:mt-[72px]" />
          <div className="mt-[48px] md:mt-[64px]">
            <Link href="/enquire" className={pillButton} data-testid="button-home-enquire">
              Make an enquiry
            </Link>
          </div>
        </div>
      </section>

      {/* The other way in, answering What's on's "Rather learn
          one-to-one?" band. */}
      <ClosingBand
        centred
        title="Rather learn in a small class?"
        text={
          <>
            Our tutors also run short group courses, workshops and{" "}
            <span className="whitespace-nowrap">walking-talking</span> mocks, each on a set date
            with a few places to book.
          </>
        }
        action={
          <Link href="/whats-on" className={pillButton} data-testid="button-home-classes">
            See what's on
          </Link>
        }
      />
    </main>
  );
}
