import * as React from "react";
import { Link } from "wouter";
import {
  useListServices,
  useListWaysToLearn,
  type ListedService,
  type WayToLearnInfo,
} from "@/client";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { ClosingBand, pillButton } from "@/components/PublicPage";
import { ServiceCard, serviceCardGrid } from "@/components/ServiceCard";
import { SubjectFilter } from "@/components/SubjectFilter";
import { formatMonth } from "@/lib/services";
import { covers, useSubjectFilter } from "@/lib/subject-filter";
import { publicTutorQueryOptions, publicTutorRequestOptions } from "@/lib/public-tutor-query";

function ListedCard({
  service,
  ways,
}: {
  service: ListedService;
  ways: readonly WayToLearnInfo[] | undefined;
}) {
  return (
    <li className="flex">
      <ServiceCard
        service={service}
        tutor={{
          name: service.tutorName,
          slug: service.tutorSlug,
          tint: service.tutorTint,
          intake: service.tutorIntake,
        }}
        ways={ways}
      />
    </li>
  );
}

/** Upcoming Services under their month on the UK clock, in start order. */
export function byMonth(services: readonly ListedService[]) {
  const months = new Map<string, ListedService[]>();
  for (const service of services) {
    if (!service.startsAt) continue;
    const month = formatMonth(service.startsAt);
    months.set(month, [...(months.get(month) ?? []), service]);
  }
  return [...months];
}

// What's on: every published Tutor's dated Services that haven't ended, of
// any Way to learn, under month headings (a run under way stays until it
// ends), then the 6 most recently ended under Past. A chosen subject narrows
// both; Past still draws on those 6. Only subjects with something upcoming
// are offered.
export default function WhatsOn() {
  const options = { query: publicTutorQueryOptions, request: publicTutorRequestOptions };
  const upcomingQuery = useListServices({ when: "upcoming" }, options);
  const pastQuery = useListServices({ when: "past" }, options);
  const { data: ways } = useListWaysToLearn(options);
  const { offered, subject, chooseSubject, matching } = useSubjectFilter(upcomingQuery.data ?? []);

  if (upcomingQuery.isLoading) return <LoadingState message="Loading what's on..." />;
  if (upcomingQuery.error || !upcomingQuery.data) {
    return <ErrorState message="Could not load what's on." onRetry={upcomingQuery.refetch} />;
  }
  const months = byMonth(matching);
  const past = (pastQuery.data ?? []).filter((service) => covers(service, subject));

  return (
    <main className="flex-1" data-testid="page-whats-on">
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[40px]">
        <div className="max-w-[1150px] mx-auto">
          <h1 className="display-title m-0">What's on</h1>
          <p className="page-lead mt-[20px] mb-0">
            <strong>Timetabled sessions with our tutors.</strong> Ask for a place and she'll get
            back to you.
          </p>
          <SubjectFilter
            offered={offered}
            subject={subject}
            onChoose={chooseSubject}
            status={`${matching.length} upcoming, ${past.length} past shown.`}
            className="mt-[28px]"
          />
        </div>
      </section>

      <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]">
        <div className="max-w-[1150px] mx-auto">
          {months.length === 0 ? (
            <div className="entry-rule pt-[18px] max-w-[40rem]" data-testid="whats-on-empty">
              <b className="block text-[20px] font-semibold">Nothing on the calendar just now.</b>
            </div>
          ) : (
            months.map(([month, list]) => (
              <div key={month} className="mb-[56px] last:mb-0">
                <h2 className="heading-entry entry-rule m-0 mb-[36px] pt-[14px]">{month}</h2>
                <ul role="list" className={serviceCardGrid}>
                  {list.map((service) => (
                    <ListedCard key={service.id} service={service} ways={ways} />
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </section>

      {past.length > 0 && (
        <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]" aria-labelledby="past">
          <div className="max-w-[1150px] mx-auto">
            <h2 id="past" className="heading-entry entry-rule m-0 mb-[10px] pt-[14px]">
              Past
            </h2>
            <p className="m-0 mb-[36px] text-[15px] text-muted-foreground">
              What our tutors have run lately. Most come round again.
            </p>
            <ul role="list" className={serviceCardGrid}>
              {past.map((service) => (
                <ListedCard key={service.id} service={service} ways={ways} />
              ))}
            </ul>
          </div>
        </section>
      )}

      <ClosingBand
        title="Rather learn one-to-one?"
        text="Many of our tutors also teach one-to-one or in pairs. Tell a tutor what would help, and she'll reply herself."
        action={
          <Link href="/" className={pillButton}>
            Choose a tutor
          </Link>
        }
      />
    </main>
  );
}
