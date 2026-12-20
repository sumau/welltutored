import * as React from "react";
import { Link } from "wouter";
import { useListWaysToLearn } from "@/client";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { ClosingBand, pillButton } from "@/components/PublicPage";
import { publicTutorQueryOptions, publicTutorRequestOptions } from "@/lib/public-tutor-query";

// Ways to learn: a section for each Way to learn that a published Tutor
// offers (at least one current Service of it, dated or not), with its
// site-wide description and who offers it. The ways nobody offers just now
// follow as one short list. Each way is anchored so profiles can link to it.
export default function WaysToLearn() {
  const { data: ways, isLoading, error, refetch } = useListWaysToLearn({
    query: publicTutorQueryOptions,
    request: publicTutorRequestOptions,
  });

  if (isLoading) return <LoadingState message="Loading ways to learn..." />;
  if (error || !ways) return <ErrorState message="Could not load the ways to learn." onRetry={refetch} />;

  const offered = ways.filter((info) => info.tutors.length > 0);
  const notOffered = ways.filter((info) => info.tutors.length === 0);

  return (
    <main className="flex-1" data-testid="page-ways-to-learn">
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[40px]">
        <div className="max-w-[1150px] mx-auto">
          <h1 className="display-title m-0">Ways to learn</h1>
          <p className="page-lead mt-[20px] mb-0">
            <strong>Each tutor teaches in her own way.</strong>{" "}
            Here's what each one is like, and who offers it.
          </p>
        </div>
      </section>

      {offered.length > 0 && (
        <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]">
          <div className="max-w-[1150px] mx-auto">
            {offered.map((info) => (
              <article
                key={info.way}
                id={info.way}
                className="entry-rule scroll-mt-[24px] grid grid-cols-1 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-x-[56px] gap-y-[20px] pt-[22px] pb-[48px] last:pb-0"
                data-testid={`way-${info.way}`}
              >
                <div>
                  <h2 className="heading-entry m-0 mb-[14px]">{info.plural}</h2>
                  <p className="m-0 max-w-[36em] text-[17px] leading-[1.6] text-foreground/85 [text-wrap:pretty]">{info.description}</p>
                </div>
                <div>
                  <p className="m-0 mb-[12px] text-[14px] font-semibold text-muted-foreground">
                    {info.tutors.length === 1 ? "Offered by" : `Offered by ${info.tutors.length} tutors`}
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
      )}

      {/* Nobody offers these just now, but a tutor may still be asked. */}
      {notOffered.length > 0 && (
        <section className="section-rule px-6 md:px-[30px] py-[56px] md:py-[80px]" aria-labelledby="ways-also-possible" data-testid="ways-not-offered">
          <div className="max-w-[1150px] mx-auto">
            <h2 id="ways-also-possible" className="heading-section m-0 mb-[36px]">Also possible — ask a tutor</h2>
            <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-[40px] gap-y-[28px]">
              {notOffered.map((info) => (
                <li key={info.way} id={info.way} className="entry-rule scroll-mt-[24px] pt-[14px]" data-testid={`way-${info.way}`}>
                  <b className="block text-[20px] font-semibold mb-[4px]">{info.plural}</b>
                  <span className="text-muted-foreground text-[16px] leading-[1.55]">{info.short}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <ClosingBand
        title="Found a way that suits you?"
        text="Each tutor's profile shows how she teaches and what she offers."
        action={<Link href="/" className={pillButton}>Choose a tutor</Link>}
      />
    </main>
  );
}
