import { useParams } from "wouter";
import * as React from "react";
import { useGetTutor, getGetTutorQueryKey, useListWaysToLearn, type Tutor, type TutorProfile as TutorProfileData, type WayToLearnInfo } from "@/client";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { CARD_REST } from "@/components/TutorCard";
import { EmptyPage } from "@/pages/not-found";
import { BackLink, ClosingBand, pillButton } from "@/components/PublicPage";
import { PUBLIC_RESOURCES_ENABLED } from "@/lib/features";
import { ServiceTile } from "@/components/ServiceTile";
import { tutorIcon } from "@/components/TutorTile";
import { ResourceTypeLabel } from "@/components/ResourceType";
import { intakeLabels, intakePillDotClasses } from "@/lib/intake";
import {
  publicTutorQueryOptions,
  publicTutorRequestOptions,
} from "@/lib/public-tutor-query";

// The end of her profile: a way on to the enquiry form, which lives only on
// /enquire, or word that she is full.
export function TutorEnquiry({ tutor }: { tutor: Tutor }) {
  const firstName = tutor.name.split(' ')[0];
  const isFull = tutor.intake === "full";
  return (
    <ClosingBand
      id="enquire"
      testId={isFull ? "tutor-enquiry-unavailable" : undefined}
      title={isFull ? `${firstName} is full for now` : `Ask about lessons with ${firstName}`}
      text={isFull
        ? `${tutor.name} is not currently accepting enquiries. Please check back later or choose another tutor.`
        : `Tell us a little about the student. ${firstName} reads every enquiry and replies herself.`}
      action={isFull ? (
        <Link href="/" className="inline-flex items-center gap-2 text-[17px] font-semibold text-foreground underline-offset-4 hover:underline w-fit" data-testid="tutor-enquiry-other-tutors">
          See the other tutors <ArrowRight size={16} />
        </Link>
      ) : (
        <Link
          href={`/enquire?tutor=${tutor.slug}`}
          className={pillButton}
          data-testid="tutor-enquiry-link"
        >
          Make an enquiry
        </Link>
      )}
    />
  );
}

// Experience and Education are free text, one entry per paragraph. An entry
// whose first line reads "dates | role" shows its dates in their own column;
// any other entry shows as written.
export function backgroundEntries(text: string) {
  return text.trim().split(/\n\s*\n/).map((paragraph) => {
    const [first, ...rest] = paragraph.split("\n");
    const match = first.match(/^(.+?)\s+\|\s+(.+)$/);
    if (!match) return { dates: "", title: "", detail: paragraph };
    return { dates: match[1], title: match[2], detail: rest.join("\n") };
  });
}

// "About <name>": her Experience and Education.
export function TutorBackground({ tutor }: { tutor: Tutor }) {
  const firstName = tutor.name.split(' ')[0];
  const rows = [
    { label: "Experience", text: tutor.experience, testId: "tutor-experience" },
    { label: "Education", text: tutor.education, testId: "tutor-education" },
  ].filter((row) => row.text);
  if (rows.length === 0) return null;

  return (
    <section className="px-6 md:px-[30px] max-w-[1210px] mx-auto pb-[56px] md:pb-[80px]" id="background">
      <h2 className="heading-section m-0 mb-[36px]" data-testid="tutor-about-heading">About {firstName}</h2>
      <div className="grid gap-[40px]">
        {rows.map((row) => (
          <div key={row.label} className="entry-rule grid grid-cols-1 md:grid-cols-[220px_1fr] gap-[12px] md:gap-[22px] pt-[14px]">
            <h3 className="heading-entry m-0">{row.label}</h3>
            <div className="grid gap-[20px] max-w-[46em] text-[16px] leading-[1.6]" data-testid={row.testId}>
              {backgroundEntries(row.text).map((entry, index) => (
                <div key={index} className="grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-x-[22px] gap-y-[2px]">
                  {entry.dates && <span className="text-muted-foreground text-[15px]">{entry.dates}</span>}
                  <div className={entry.dates ? "" : "sm:col-span-2"}>
                    {entry.title && <b className="block font-semibold text-foreground">{entry.title}</b>}
                    {entry.detail && <span className="block text-muted-foreground whitespace-pre-wrap">{entry.detail}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TutorResources({ tutor }: { tutor: Tutor }) {
  if (!PUBLIC_RESOURCES_ENABLED || tutor.resources.length === 0) {
    return null;
  }
  const firstName = tutor.name.split(' ')[0];

  return (
    <section className="bg-secondary px-6 md:px-[30px] py-[60px] md:py-[88px]" id="resources">
      <div className="max-w-[1150px] mx-auto">
        <span className="block uppercase tracking-[0.17em] text-[10px] font-bold text-primary mb-4">From {firstName}'s desk</span>
        <h2 className="font-serif text-[clamp(43px,5vw,67px)] leading-[0.91] tracking-tight m-0 mb-6">
          Small notes for<br /><em>big ideas.</em>
        </h2>
        <p className="text-muted-foreground text-[14px] leading-[1.7] max-w-[490px]">
          A few of {firstName}'s tutor-written resources — practical, personal and designed to be picked up between lessons.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-[1.25fr_0.75fr] gap-[14px] mt-[38px]">
          {tutor.resources[0] && (
            <Link href={`/resources/${tutor.resources[0].slug}`} className="bg-card p-[27px] min-h-[225px] md:min-h-[274px] text-left hover:-translate-y-1 transition-transform border border-border flex flex-col justify-between" style={{ backgroundColor: tutor.tint }}>
               <div>
                 <ResourceTypeLabel
                   type={tutor.resources[0].type}
                   className="text-[10px] uppercase tracking-[0.13em] text-foreground font-bold opacity-80"
                 />
                 <span className="text-[10px] uppercase tracking-[0.13em] text-foreground font-bold opacity-80">
                   · {tutor.resources[0].readMinutes} min read
                 </span>
                <h3 className="font-serif text-[29px] leading-[1.03] tracking-tight mt-[25px] mb-[20px] max-w-[400px]">{tutor.resources[0].title}</h3>
              </div>
              <footer className="border-t border-foreground/10 pt-[12px] text-[11px] flex justify-between items-center w-full mt-auto">
                <span className="font-medium text-foreground">By {firstName} {tutor.name.split(' ')[1]}</span>
                 <span className="flex items-center gap-1.5 text-foreground/80">Open resource <ArrowRight size={12} /></span>
              </footer>
            </Link>
          )}
          
          <div className="grid gap-[14px]">
            {tutor.resources.slice(1, 3).map(resource => (
              <Link href={`/resources/${resource.slug}`} key={resource.id} className="bg-card p-[27px] min-h-[140px] text-left hover:-translate-y-1 transition-transform border border-border flex flex-col justify-between">
                 <div>
                   <ResourceTypeLabel
                     type={resource.type}
                     className="text-[10px] uppercase tracking-[0.13em] text-primary font-bold"
                   />
                  <h3 className="font-serif text-[22px] leading-[1.05] tracking-tight mt-[16px] mb-[20px]">{resource.title}</h3>
                </div>
                <footer className="border-t border-border pt-[12px] text-[11px] flex justify-between items-center w-full mt-auto">
                  <span className="font-medium">By {firstName}</span>
                   <span className="text-muted-foreground flex items-center gap-1.5">Open resource <ArrowRight size={12} /></span>
                </footer>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// "How <name> teaches", straight after the first screen, on her tint: her
// approach as a wide white note, then her teaching points as smaller ones,
// all tilted like her own words. Only what she has filled in shows, and
// nothing at all hides the section.
export function TutorTeachingPoints({ tutor }: { tutor: Tutor }) {
  const firstName = tutor.name.split(' ')[0];
  const approach = tutor.teachingIntro?.trim();
  const points = tutor.teachingPoints.filter((point) => point.title.trim() && point.body.trim());
  if (!approach && points.length === 0) return null;
  return (
      <section className="px-6 md:px-[30px] py-[56px] md:py-[80px]" data-testid="tutor-teaching-points" style={{ backgroundColor: tutor.tint }}>
        <div className="max-w-[1150px] mx-auto">
          <h2 className="heading-section m-0 mb-[36px]">
            How {firstName} teaches
          </h2>
          {approach && (
            <figure
              className="note-card max-w-[760px] m-0 mb-[40px] px-[26px] md:px-[34px] pt-[24px] md:pt-[30px] pb-[24px] md:pb-[30px]"
              style={{ "--tint": "hsl(var(--card))", "--rest": "-0.6deg" } as React.CSSProperties}
              data-testid="tutor-approach"
            >
              <figcaption className="note-card-head text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.02em] font-medium pb-[12px]">
                {firstName}'s approach
              </figcaption>
              <blockquote className="note-card-body text-[20px] md:text-[22px] [--rule:34px] m-0">
                {approach}
              </blockquote>
            </figure>
          )}
          {points.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-[24px]">
              {points.map((point, index) => (
                <article
                  key={`${point.title}-${index}`}
                  className="note-card px-[22px] pt-[20px] pb-[18px]"
                  style={{ "--tint": "hsl(var(--card))", "--rest": CARD_REST[index % CARD_REST.length] } as React.CSSProperties}
                >
                  <h3 className="note-card-head font-serif font-medium text-[22px] leading-[1.2] tracking-[-0.02em] m-0 pb-[10px]">
                    {point.title}
                  </h3>
                  <p className="note-card-body text-[16px] m-0">
                    {point.body}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
  );
}

// The first screen always aims for four tiles: all her current Services,
// then, while there are fewer than four, her most recently ended ones to make
// up the number. More than four current Services all show; none is hidden.
export const FIRST_SCREEN_TILES = 4;
export function firstScreenPast(tutor: Pick<TutorProfileData, "services" | "pastServices">) {
  return tutor.pastServices.slice(0, Math.max(0, FIRST_SCREEN_TILES - tutor.services.length));
}

// "Learning with <name>": her Services as tiles in her tint, on the right of
// her first screen, undated first in the site's order of ways to learn, then
// dated by start (the API's order), then any past ones making up four. An
// undated tile shows her Availability in place of a date. Hidden when she
// has none at all.
export function TutorServices({ tutor, ways }: { tutor: TutorProfileData; ways: readonly WayToLearnInfo[] | undefined }) {
  const tiles = [...tutor.services, ...firstScreenPast(tutor)];
  if (tiles.length === 0) return null;
  const firstName = tutor.name.split(' ')[0];
  return (
    <section id="services" aria-labelledby="tutor-services-title" data-testid="tutor-services">
      <h2 id="tutor-services-title" className="sr-only">Learning with {firstName}</h2>
      {/* Two to a row, as on Home; a lone Service leaves its neighbour blank. */}
      <ul role="list" className="list-none m-0 p-0 grid grid-cols-2 gap-[10px] lg:gap-[14px]">
        {tiles.map((service, index) => (
          <li key={service.id} className="deal-in flex" style={{ "--delay": `${index * 60}ms` } as React.CSSProperties}>
            <ServiceTile service={service} tutor={tutor} ways={ways} availability={tutor.availability || undefined} />
          </li>
        ))}
      </ul>
      {tutor.intake === "full" ? (
        <p className="m-0 mt-[16px] text-[15px] text-muted-foreground">
          {firstName} is full for now, so she isn't taking enquiries for lessons or places.
        </p>
      ) : (
        <Link href="/ways-to-learn" className="inline-flex items-center gap-2 mt-[16px] text-[15px] font-semibold underline-offset-4 hover:underline">
          What each way to learn is like <ArrowRight size={15} />
        </Link>
      )}
    </section>
  );
}

// Her 6 most recently ended Services, as grey "Took place" tiles, less any
// already making up her first screen.
export function TutorPastServices({ tutor, ways }: { tutor: TutorProfileData; ways: readonly WayToLearnInfo[] | undefined }) {
  const past = tutor.pastServices.slice(firstScreenPast(tutor).length);
  if (past.length === 0) return null;
  const firstName = tutor.name.split(' ')[0];
  return (
    <section className="max-w-[1210px] mx-auto px-6 md:px-[30px] pb-[56px] md:pb-[80px]" aria-labelledby="past-services" data-testid="tutor-past-services">
      <h2 id="past-services" className="heading-entry entry-rule m-0 mb-[10px] pt-[14px]">
        Past
      </h2>
      <p className="m-0 mb-[28px] text-[15px] text-muted-foreground">What {firstName} has run lately. Most come round again.</p>
      <ul role="list" className="list-none m-0 p-0 grid grid-cols-2 lg:grid-cols-4 gap-[10px] lg:gap-[14px]">
        {past.map((service) => (
          <li key={service.id} className="flex">
            <ServiceTile service={service} tutor={tutor} ways={ways} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function TutorProfile() {
  const { slug } = useParams<{ slug: string }>();
  const { data: tutor, isLoading, error, refetch } = useGetTutor(slug as string, {
    query: {
      ...publicTutorQueryOptions,
      enabled: !!slug,
      queryKey: getGetTutorQueryKey(slug as string),
    },
    request: publicTutorRequestOptions,
  });
  const { data: ways } = useListWaysToLearn({
    query: publicTutorQueryOptions,
    request: publicTutorRequestOptions,
  });

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  if (isLoading) return <LoadingState message="Loading profile..." />;
  // A link to a tutor who isn't listed is a missing page, not a failed load.
  if (error?.status === 404) {
    return (
      <EmptyPage
        title="We couldn't find that tutor"
        message="She may no longer be listed. The tutors who are listed are all on the home page."
      />
    );
  }
  if (error || !tutor) return <ErrorState message="Could not load this tutor's profile." onRetry={refetch} />;

  const firstName = tutor.name.split(' ')[0];
  const isFull = tutor.intake === "full";
  const TutorIcon = tutorIcon(tutor.slug);

  return (
    <main className="flex-1" data-testid={`page-tutor-${tutor.slug}`}>
      {/* First screen, as on Home: from lg the back link and the hero fill
          the screen under the 82px header, who she is on the left and her
          Services as tiles on the right (Home's mirror). Below lg who she
          is comes first, her tiles straight after. How she teaches, her
          approach first, follows the first screen. */}
      <div className="lg:min-h-[calc(100svh-82px)] lg:flex lg:flex-col">
      <div className="w-full max-w-[1210px] mx-auto px-6 md:px-[30px] pt-6 h-[48px] flex justify-between items-center text-[14px] text-muted-foreground font-medium">
        <BackLink />
        <div className="hidden sm:flex items-center gap-6">
          {PUBLIC_RESOURCES_ENABLED && tutor.resources.length > 0 && (
            <button onClick={() => jumpTo('resources')} className="hover:text-foreground">Her resources</button>
          )}
        </div>
      </div>

      {/* Hero: who she is, beside her Services */}
      <section className="lg:flex-1 w-full max-w-[1210px] mx-auto px-6 md:px-[30px] lg:py-[28px] grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-x-[56px] lg:items-center">
        <div className="flex flex-col justify-center pt-[20px] pb-[28px] lg:py-0">
          {/* Sized by the screen's height as well as its width, so a long
              name still leaves room for the button on a short laptop. */}
          {/* Her subject's icon beside her name, on a square of her tint: a
              small copy of her Home tile. */}
          <div className="flex items-start gap-[0.28em] text-[clamp(40px,min(5vw,10svh),68px)] mb-[10px]">
            <span
              className="note-card shrink-0 flex items-center justify-center w-[1em] h-[1em] mt-[0.02em]"
              style={{ "--tint": tutor.tint } as React.CSSProperties}
              aria-hidden="true"
              data-testid="tutor-icon"
            >
              <TutorIcon className="w-[0.6em] h-[0.6em] text-foreground" strokeWidth={1.6} />
            </span>
            <h1 className="font-serif font-bold tracking-[-0.04em] leading-[1.02] [text-wrap:balance] m-0" data-testid="tutor-name">
              {tutor.name}
            </h1>
          </div>
          <p className="text-[19px] font-semibold mb-[18px]" data-testid="tutor-subject-kicker">
            {tutor.subject}
          </p>
          {/* A status line, not a pill, so it isn't mistaken for the button below. */}
          <p className="flex items-center gap-[8px] text-[15px] font-semibold text-foreground m-0 mb-[22px]" data-testid="tutor-intake">
            <span className={`w-[9px] h-[9px] rounded-full ${intakePillDotClasses[tutor.intake]}`} aria-hidden="true" />
            {intakeLabels[tutor.intake]}
          </p>
          <p className="max-w-[36em] text-muted-foreground text-[18px] leading-[1.6] m-0" data-testid="tutor-intro">
            {tutor.profileSummary}
          </p>
          {/* The same form as the header's "Make an enquiry", with her chosen. */}
          {!isFull && (
            <Link
              href={`/enquire?tutor=${tutor.slug}`}
              className={`mt-[24px] lg:mt-[28px] ${pillButton.replace("py-3.5", "py-2.5 lg:py-3.5")}`}
              data-testid="button-profile-enquire"
            >
              Ask about lessons with {firstName}
            </Link>
          )}
        </div>
        <div className="pb-[40px] lg:pb-0">
          <TutorServices tutor={tutor} ways={ways} />
        </div>
      </section>
      </div>

      <TutorTeachingPoints tutor={tutor} />
      {/* About and Past share one gap below her tinted section, whichever
          of them she has. */}
      <div className="pt-[56px] md:pt-[80px]">
        <TutorBackground tutor={tutor} />
        <TutorPastServices tutor={tutor} ways={ways} />
      </div>

      <TutorResources tutor={tutor} />

      <TutorEnquiry tutor={tutor} />
    </main>
  );
}
