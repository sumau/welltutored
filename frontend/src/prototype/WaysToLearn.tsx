import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { isDatedKind, kindOrder, kinds, services, tutorBySlug, upcomingClasses, type ProtoTutor } from "./fixture";

// PROTOTYPE: the public Ways to learn page. One section per kind, anchored so
// profiles and Class pages can link straight to it, with the kind's site-wide
// description and the tutors who offer it. Dated kinds also say how many
// Classes are coming up and link to What's on (no filters).
export default function WaysToLearn() {
  const upcoming = upcomingClasses();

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
            {kindOrder.map((kind) => (
              <a key={kind} href={`#${kind}`} className="rounded-full h-[36px] px-[14px] inline-flex items-center text-[15px] font-semibold border-[1.5px] bg-white text-foreground border-foreground/20 hover:border-foreground/60 transition-colors">
                {kinds[kind].plural}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]">
        <div className="max-w-[1150px] mx-auto">
          {kindOrder.map((kind) => {
            const info = kinds[kind];
            const who = services
              .filter((s) => s.kind === kind)
              .map((s) => tutorBySlug(s.tutorSlug))
              .filter((t): t is ProtoTutor => Boolean(t));
            const dated = isDatedKind(kind);
            const count = upcoming.filter((c) => c.kind === kind).length;
            return (
              <article
                key={kind}
                id={kind}
                className="scroll-mt-[24px] grid grid-cols-1 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-x-[56px] gap-y-[20px] border-t-2 border-foreground pt-[22px] pb-[48px]"
              >
                <div>
                  <h2 className="text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 mb-[6px]">
                    {info.plural}
                  </h2>
                  <p className="m-0 mb-[14px] text-[15px] font-semibold text-muted-foreground">
                    {dated ? "On set dates · ask for a place" : "Arranged by enquiry"}
                  </p>
                  <p className="m-0 max-w-[36em] text-[17px] leading-[1.6] text-foreground/85 [text-wrap:pretty]">{info.description}</p>
                  {dated && (
                    <Link href="/prototype/sessions" className="mt-[16px] inline-flex items-center gap-2 text-[16px] font-semibold underline underline-offset-4">
                      {count === 0 ? "None on the calendar just now" : count === 1 ? "1 coming up" : `${count} coming up`} <ArrowRight size={15} />
                    </Link>
                  )}
                </div>
                <div>
                  <p className="m-0 mb-[12px] text-[14px] font-semibold text-muted-foreground">
                    {who.length === 0 ? "No tutors offer this yet" : who.length === 1 ? "Offered by" : `Offered by ${who.length} tutors`}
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
