import { Link } from "wouter";
import { format, parseISO } from "date-fns";
import { ServiceCard } from "./ServiceCard";
import { pastServices, upcomingServices } from "./fixture";

// PROTOTYPE (#182): What's on, at /whats-on in the real build. Every dated,
// upcoming Service from every Tutor, of any Way to learn, under month
// headings (a run under way stays until it ends), then the 6 most recently
// ended under Past. No filters.
export default function WhatsOn() {
  const upcoming = upcomingServices();
  const past = pastServices();
  const months = upcoming.reduce<Map<string, typeof upcoming>>((acc, c) => {
    const key = format(parseISO(c.startsAt!), "MMMM yyyy");
    acc.set(key, [...(acc.get(key) ?? []), c]);
    return acc;
  }, new Map());

  return (
    <main className="flex-1" data-testid="page-whats-on">
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[40px]">
        <div className="max-w-[1150px] mx-auto">
          <h1 className="text-[clamp(42px,5.2vw,72px)] leading-[0.95] tracking-[-0.04em] font-bold m-0 max-w-[14ch]">
            What's on
          </h1>
          <p className="text-[18px] leading-[1.5] mt-[20px] mb-0 max-w-[40rem] text-foreground/80 [text-wrap:pretty]">
            <strong className="font-semibold text-foreground">Workshops, live mocks, topic blocks and courses on set dates, each run by one of our tutors.</strong>{" "}
            Ask for a place with a short form, and the tutor confirms it herself.{" "}
            <Link href="/prototype/ways-to-learn" className="font-semibold text-foreground underline underline-offset-4">
              What each way to learn is like
            </Link>
          </p>
        </div>
      </section>

      <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]">
        <div className="max-w-[1150px] mx-auto">
          {upcoming.length === 0 ? (
            <div className="border-t-2 border-foreground pt-[18px] max-w-[40rem]">
              <b className="block text-[20px] font-semibold mb-[6px]">Nothing on the calendar just now.</b>
              <p className="m-0 text-muted-foreground text-[16px] leading-[1.55]">
                New dates go up every few weeks. In the meantime, every tutor teaches one-to-one.
              </p>
            </div>
          ) : (
            [...months].map(([month, list]) => (
              <div key={month} className="mb-[56px] last:mb-0">
                <h2 className="text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 mb-[36px] pb-[12px] border-b-2 border-foreground">
                  {month}
                </h2>
                <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
                  {list.map((c) => (
                    <li key={c.id} className="flex">
                      <ServiceCard item={c} underMonth className="w-full" />
                    </li>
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
            <p className="m-0 mb-[36px] text-[15px] text-muted-foreground">
              What our tutors have run lately. Most come round again.
            </p>
            <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
              {past.map((c) => (
                <li key={c.id} className="flex">
                  <ServiceCard item={c} className="w-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="px-6 md:px-[30px] py-[56px] md:py-[80px] border-t border-border">
        <div className="max-w-[1150px] mx-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-end gap-x-[24px] gap-y-[18px]">
          <h2 className="text-[clamp(32px,4vw,48px)] leading-[1.05] tracking-[-0.03em] font-bold m-0">
            Rather learn one-to-one?
          </h2>
          <p className="m-0 md:row-start-2 max-w-[40em] text-muted-foreground text-[17px] leading-[1.6]">
            Every tutor also teaches one-to-one, and some teach pairs. Tell her what would help, and she'll reply herself.
          </p>
          <Link href="/" className="md:col-start-2 md:row-start-1 rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors inline-flex w-fit">
            Choose a tutor
          </Link>
        </div>
      </section>
    </main>
  );
}
