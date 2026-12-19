import * as React from "react";
import { Link } from "wouter";
import { useListWaysToLearn } from "@/client";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { publicTutorQueryOptions, publicTutorRequestOptions } from "@/lib/public-tutor-query";

// Ways to learn: one section per Way to learn, anchored so profiles can link
// straight to it, with its site-wide description and the published Tutors
// with at least one current Service of it, dated or not.
export default function WaysToLearn() {
  const { data: ways, isLoading, error, refetch } = useListWaysToLearn({
    query: publicTutorQueryOptions,
    request: publicTutorRequestOptions,
  });

  if (isLoading) return <LoadingState message="Loading ways to learn..." />;
  if (error || !ways) return <ErrorState message="Could not load the ways to learn." onRetry={refetch} />;

  return (
    <main className="flex-1" data-testid="page-ways-to-learn">
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[40px]">
        <div className="max-w-[1150px] mx-auto">
          <h1 className="text-[clamp(42px,5.2vw,72px)] leading-[0.95] tracking-[-0.04em] font-bold m-0 max-w-[14ch]">Ways to learn</h1>
          <p className="text-[18px] leading-[1.5] mt-[20px] mb-0 max-w-[40rem] text-foreground/80 [text-wrap:pretty]">
            <strong className="font-semibold text-foreground">
              Every tutor teaches one-to-one. Many also teach pairs, small groups and live mocks.
            </strong>{" "}
            Here's what each is like, and who offers it.{" "}
            <Link href="/whats-on" className="font-semibold text-foreground underline underline-offset-4">
              See what's on
            </Link>
          </p>
          <nav aria-label="Ways to learn" className="mt-[28px] flex flex-wrap gap-[8px]">
            {ways.map((info) => (
              <a
                key={info.way}
                href={`#${info.way}`}
                className="rounded-full h-[36px] px-[14px] inline-flex items-center text-[15px] font-semibold border-[1.5px] bg-white text-foreground border-foreground/20 hover:border-foreground/60 transition-colors"
              >
                {info.plural}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]">
        <div className="max-w-[1150px] mx-auto">
          {ways.map((info) => (
            <article
              key={info.way}
              id={info.way}
              className="scroll-mt-[24px] grid grid-cols-1 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-x-[56px] gap-y-[20px] border-t-2 border-foreground pt-[22px] pb-[48px]"
              data-testid={`way-${info.way}`}
            >
              <div>
                <h2 className="text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 mb-[14px]">{info.plural}</h2>
                <p className="m-0 max-w-[36em] text-[17px] leading-[1.6] text-foreground/85 [text-wrap:pretty]">{info.description}</p>
              </div>
              <div>
                <p className="m-0 mb-[12px] text-[14px] font-semibold text-muted-foreground">
                  {info.tutors.length === 0
                    ? "No tutors offer this just now"
                    : info.tutors.length === 1
                      ? "Offered by"
                      : `Offered by ${info.tutors.length} tutors`}
                </p>
                <ul role="list" className="list-none m-0 p-0 flex flex-wrap gap-[10px]">
                  {info.tutors.map((tutor) => (
                    <li key={tutor.slug}>
                      <Link
                        href={`/tutors/${tutor.slug}`}
                        className="inline-flex items-center gap-[9px] rounded-full h-[38px] pl-[6px] pr-[14px] text-[15px] font-semibold border-[1.5px] border-foreground/15 bg-white hover:border-foreground/60 transition-colors"
                      >
                        <span className="w-[26px] h-[26px] rounded-full" style={{ backgroundColor: tutor.tint }} aria-hidden="true" />
                        {tutor.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
