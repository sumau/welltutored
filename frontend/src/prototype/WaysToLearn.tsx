import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { isCurrent, isDated, services, tutorBySlug, upcomingServices, wayOrder, ways, type ProtoTutor } from "./fixture";

// PROTOTYPE (#182): the public Ways to learn page. One section per Way to
// learn, anchored so profiles can link straight to it, with its site-wide
// description and the published Tutors with at least one current Service of
// it, dated or not. With any upcoming on set dates, a count links to What's on.
export default function WaysToLearn() {
  const upcoming = upcomingServices();
  const current = services.filter(isCurrent);

  return (
    <main className="flex-1" data-testid="page-ways-to-learn">
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[40px]">
        <div className="max-w-[1150px] mx-auto">
          <h1 className="text-[clamp(42px,5.2vw,72px)] leading-[0.95] tracking-[-0.04em] font-bold m-0 max-w-[14ch]">
            Ways to learn
          </h1>
          <p className="text-[18px] leading-[1.5] mt-[20px] mb-0 max-w-[40rem] text-foreground/80 [text-wrap:pretty]">
            <strong className="font-semibold text-foreground">Every tutor teaches one-to-one. Many also teach pairs, small groups and live mocks.</strong>{" "}
            Here's what each is like, and who offers it.
          </p>
          <nav aria-label="Ways to learn" className="mt-[28px] flex flex-wrap gap-[8px]">
            {wayOrder.map((way) => (
              <a key={way} href={`#${way}`} className="rounded-full h-[36px] px-[14px] inline-flex items-center text-[15px] font-semibold border-[1.5px] bg-white text-foreground border-foreground/20 hover:border-foreground/60 transition-colors">
                {ways[way].plural}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]">
        <div className="max-w-[1150px] mx-auto">
          {wayOrder.map((way) => {
            const info = ways[way];
            const own = current.filter((s) => s.way === way);
            const who = [...new Set(own.map((s) => s.tutorSlug))]
              .map((slug) => tutorBySlug(slug))
              .filter((t): t is ProtoTutor => Boolean(t));
            const ongoing = own.some((s) => !isDated(s));
            const count = upcoming.filter((s) => s.way === way).length;
            return (
              <article
                key={way}
                id={way}
                className="scroll-mt-[24px] grid grid-cols-1 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-x-[56px] gap-y-[20px] border-t-2 border-foreground pt-[22px] pb-[48px]"
              >
                <div>
                  <h2 className="text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 mb-[14px]">
                    {info.plural}
                  </h2>
                  <p className="m-0 max-w-[36em] text-[17px] leading-[1.6] text-foreground/85 [text-wrap:pretty]">{info.description}</p>
                  <p className="mt-[16px] mb-0 flex flex-wrap gap-x-[20px] gap-y-[6px] text-[15px] font-semibold">
                    {ongoing && <span className="text-muted-foreground">Ongoing: ask a tutor below</span>}
                    {count > 0 && (
                      <Link href="/prototype/whats-on" className="inline-flex items-center gap-2 underline underline-offset-4">
                        {count === 1 ? "1 on set dates" : `${count} on set dates`} <ArrowRight size={15} />
                      </Link>
                    )}
                  </p>
                </div>
                <div>
                  <p className="m-0 mb-[12px] text-[14px] font-semibold text-muted-foreground">
                    {who.length === 0 ? "No tutors offer this just now" : who.length === 1 ? "Offered by" : `Offered by ${who.length} tutors`}
                  </p>
                  <ul role="list" className="list-none m-0 p-0 flex flex-wrap gap-[10px]">
                    {who.map((t) => (
                      <li key={t.slug}>
                        <Link
                          href={`/prototype/tutors/${t.slug}`}
                          className="inline-flex items-center gap-[9px] rounded-full h-[38px] pl-[6px] pr-[14px] text-[15px] font-semibold border-[1.5px] border-foreground/15 bg-white hover:border-foreground/60 transition-colors"
                        >
                          <span className="w-[26px] h-[26px] rounded-full" style={{ backgroundColor: t.tint }} aria-hidden="true" />
                          {t.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
