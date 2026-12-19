import * as React from "react";
import { Link } from "wouter";
import { useListServices, useListWaysToLearn, type ListedService, type WayToLearnInfo } from "@/client";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { ServiceCard, serviceCardGrid } from "@/components/ServiceCard";
import { formatMonth } from "@/lib/services";
import { publicTutorQueryOptions, publicTutorRequestOptions } from "@/lib/public-tutor-query";

function ListedCard({
  service,
  ways,
  underMonth = false,
}: {
  service: ListedService;
  ways: readonly WayToLearnInfo[] | undefined;
  underMonth?: boolean;
}) {
  return (
    <li className="flex">
      <ServiceCard
        service={service}
        tutor={{ name: service.tutorName, slug: service.tutorSlug, tint: service.tutorTint, intake: service.tutorIntake }}
        ways={ways}
        underMonth={underMonth}
        className="w-full"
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
// ends), then the 6 most recently ended under Past. No filters.
export default function WhatsOn() {
  const options = { query: publicTutorQueryOptions, request: publicTutorRequestOptions };
  const upcomingQuery = useListServices({ when: "upcoming" }, options);
  const pastQuery = useListServices({ when: "past" }, options);
  const { data: ways } = useListWaysToLearn(options);

  if (upcomingQuery.isLoading) return <LoadingState message="Loading what's on..." />;
  if (upcomingQuery.error || !upcomingQuery.data) {
    return <ErrorState message="Could not load what's on." onRetry={upcomingQuery.refetch} />;
  }
  const months = byMonth(upcomingQuery.data);
  const past = pastQuery.data ?? [];

  return (
    <main className="flex-1" data-testid="page-whats-on">
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[40px]">
        <div className="max-w-[1150px] mx-auto">
          <h1 className="text-[clamp(42px,5.2vw,72px)] leading-[0.95] tracking-[-0.04em] font-bold m-0 max-w-[14ch]">What's on</h1>
          <p className="text-[18px] leading-[1.5] mt-[20px] mb-0 max-w-[40rem] text-foreground/80 [text-wrap:pretty]">
            <strong className="font-semibold text-foreground">
              Workshops, live mocks, topic blocks and courses on set dates, each run by one of our tutors.
            </strong>{" "}
            Ask for a place with a short form, and the tutor confirms it herself.{" "}
            <Link href="/ways-to-learn" className="font-semibold text-foreground underline underline-offset-4">
              What each way to learn is like
            </Link>
          </p>
        </div>
      </section>

      <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]">
        <div className="max-w-[1150px] mx-auto">
          {months.length === 0 ? (
            <div className="border-t-2 border-foreground pt-[18px] max-w-[40rem]" data-testid="whats-on-empty">
              <b className="block text-[20px] font-semibold mb-[6px]">Nothing on the calendar just now.</b>
              <p className="m-0 text-muted-foreground text-[16px] leading-[1.55]">
                New dates go up every few weeks. In the meantime, you can enquire with a tutor directly.
              </p>
            </div>
          ) : (
            months.map(([month, list]) => (
              <div key={month} className="mb-[56px] last:mb-0">
                <h2 className="text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 mb-[36px] pb-[12px] border-b-2 border-foreground">
                  {month}
                </h2>
                <ul role="list" className={serviceCardGrid}>
                  {list.map((service) => (
                    <ListedCard key={service.id} service={service} ways={ways} underMonth />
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
            <h2 id="past" className="text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 mb-[10px] pb-[12px] border-b-2 border-foreground/30 text-foreground/70">
              Past
            </h2>
            <p className="m-0 mb-[36px] text-[15px] text-muted-foreground">What our tutors have run lately. Most come round again.</p>
            <ul role="list" className={serviceCardGrid}>
              {past.map((service) => (
                <ListedCard key={service.id} service={service} ways={ways} />
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="px-6 md:px-[30px] py-[56px] md:py-[80px] border-t border-border">
        <div className="max-w-[1150px] mx-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-end gap-x-[24px] gap-y-[18px]">
          <h2 className="text-[clamp(32px,4vw,48px)] leading-[1.05] tracking-[-0.03em] font-bold m-0">Rather learn one-to-one?</h2>
          <p className="m-0 md:row-start-2 max-w-[40em] text-muted-foreground text-[17px] leading-[1.6]">
            Many of our tutors also teach one-to-one or in pairs. Tell a tutor what would help, and she'll reply herself.
          </p>
          <Link
            href="/"
            className="md:col-start-2 md:row-start-1 rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors inline-flex w-fit"
          >
            Choose a tutor
          </Link>
        </div>
      </section>
    </main>
  );
}
