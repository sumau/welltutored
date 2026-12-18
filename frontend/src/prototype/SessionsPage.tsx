import * as React from "react";
import { Link, useSearch } from "wouter";
import { format, parseISO } from "date-fns";
import { SessionCard } from "./SessionCard";
import { kindKey, kindPlural, pastSessions, tutors, upcomingSessions, type SessionView } from "./fixture";

// PROTOTYPE: every upcoming dated Session from every Tutor, grouped by month,
// with two light filters (kind and subject) as rows of toggle pills, then the
// classes already run, most recent first, under the same filters.
export default function SessionsPage() {
  const search = new URLSearchParams(useSearch());
  const [kind, setKind] = React.useState<string>(search.get("type") || "all");
  const [subject, setSubject] = React.useState<string>(search.get("subject") || "all");
  const [tutor, setTutor] = React.useState<string>(search.get("tutor") || "all");

  // Keep the choice in the address, so a filtered list can be linked to.
  React.useEffect(() => {
    const params = new URLSearchParams();
    if (kind !== "all") params.set("type", kind);
    if (subject !== "all") params.set("subject", subject);
    if (tutor !== "all") params.set("tutor", tutor);
    const query = params.toString();
    history.replaceState(history.state, "", window.location.pathname + (query ? `?${query}` : ""));
  }, [kind, subject, tutor]);

  const all = upcomingSessions();
  const subjects = [...new Set(all.map((s) => s.offering.subject))].sort();
  // Every kind on the calendar, the fixed ones first, then Tutors' own.
  const offeredKinds = [...new Map(all.map((s) => [kindKey(s.offering), kindPlural(s.offering)])).entries()]
    .sort(([a], [b]) => Number(a.startsWith("own:")) - Number(b.startsWith("own:")));
  const matches = (s: SessionView) =>
    (kind === "all" || kindKey(s.offering) === kind) &&
    (subject === "all" || s.offering.subject === subject) &&
    (tutor === "all" || s.tutor.slug === tutor);
  const shown = all.filter(matches);
  const past = pastSessions().filter(matches);
  const months = shown.reduce<Map<string, typeof shown>>((acc, s) => {
    const key = format(parseISO(s.startsAt), "MMMM yyyy");
    acc.set(key, [...(acc.get(key) ?? []), s]);
    return acc;
  }, new Map());
  const filtered = kind !== "all" || subject !== "all" || tutor !== "all";
  const tutorName = tutors.find((t) => t.slug === tutor)?.name;

  return (
    <main className="flex-1" data-testid="page-sessions">
      <section className="px-6 md:px-[30px] pt-[28px] md:pt-[48px] pb-[32px]">
        <div className="max-w-[1150px] mx-auto">
          <h1 className="text-[clamp(42px,5.2vw,72px)] leading-[0.95] tracking-[-0.04em] font-bold m-0 max-w-[14ch]">
            Classes and mocks
          </h1>
          <p className="text-[18px] leading-[1.5] mt-[20px] mb-0 max-w-[40rem] text-foreground/80 [text-wrap:pretty]">
            <strong className="font-semibold text-foreground">Small classes, workshops and walking-talking mocks, each run by one of our tutors.</strong>{" "}
            Ask for a place with a short form, and the tutor confirms it herself.
          </p>

          <div className="mt-[36px] grid gap-[16px]" role="group" aria-label="Filter sessions">
            <FilterRow label="Kind" value={kind} onChange={setKind}
              options={[{ value: "all", label: "All kinds" }, ...offeredKinds.map(([value, label]) => ({ value, label }))]} />
            <FilterRow label="Subject" value={subject} onChange={setSubject}
              options={[{ value: "all", label: "All subjects" }, ...subjects.map((s) => ({ value: s, label: s }))]} />
            {tutor !== "all" && (
              <p className="m-0 text-[15px] flex flex-wrap items-center gap-x-[12px]">
                Only {tutorName}'s sessions.
                <button type="button" onClick={() => setTutor("all")} className="font-semibold underline underline-offset-4 hover:text-primary-border">
                  Show every tutor
                </button>
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]" aria-live="polite">
        <div className="max-w-[1150px] mx-auto">
          {shown.length === 0 ? (
            <div className="border-t-2 border-foreground pt-[18px] max-w-[40rem]">
              <b className="block text-[20px] font-semibold mb-[6px]">Nothing on with those choices yet.</b>
              <p className="m-0 text-muted-foreground text-[16px] leading-[1.55]">
                Try another subject or kind, or{" "}
                <button type="button" className="font-semibold text-foreground underline underline-offset-4" onClick={() => { setKind("all"); setSubject("all"); setTutor("all"); }}>
                  clear the filters
                </button>.
              </p>
            </div>
          ) : (
            [...months].map(([month, list]) => (
              <div key={month} className="mb-[56px] last:mb-0">
                <h2 className="text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 mb-[36px] pb-[12px] border-b-2 border-foreground">
                  {month}
                </h2>
                <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
                  {list.map((s) => (
                    <li key={s.id} className="flex">
                      <SessionCard session={s} underMonth className="w-full" />
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
          {filtered && shown.length > 0 && (
            <p className="mt-[40px] mb-0 text-[15px] text-muted-foreground">
              Showing {shown.length} of {all.length} sessions.
            </p>
          )}
        </div>
      </section>

      {past.length > 0 && (
        <section className="px-6 md:px-[30px] pb-[56px] md:pb-[80px]" aria-labelledby="past-classes">
          <div className="max-w-[1150px] mx-auto">
            <h2 id="past-classes" className="text-[clamp(26px,2.6vw,32px)] leading-[1.1] tracking-[-0.03em] font-bold m-0 mb-[10px] pb-[12px] border-b-2 border-foreground/30 text-foreground/70">
              Past classes
            </h2>
            <p className="m-0 mb-[36px] text-[15px] text-muted-foreground">
              What our tutors have run lately. Most come round again.
            </p>
            <ul role="list" className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[28px] gap-y-[44px]">
              {past.map((s) => (
                <li key={s.id} className="flex">
                  <SessionCard session={s} past className="w-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Datadog's "Request a session", as an Enquiry to a named tutor. */}
      <section className="px-6 md:px-[30px] py-[56px] md:py-[80px] border-t border-border">
        <div className="max-w-[1150px] mx-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-end gap-x-[24px] gap-y-[18px]">
          <h2 className="text-[clamp(32px,4vw,48px)] leading-[1.05] tracking-[-0.03em] font-bold m-0">
            Rather learn one-to-one?
          </h2>
          <p className="m-0 md:row-start-2 max-w-[40em] text-muted-foreground text-[17px] leading-[1.6]">
            Every tutor also teaches one-to-one, and most teach pairs. Tell her what would help, and she'll reply herself.
          </p>
          <Link href="/" className="md:col-start-2 md:row-start-1 rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors inline-flex w-fit">
            Choose a tutor
          </Link>
        </div>
      </section>
    </main>
  );
}

function FilterRow({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline gap-[10px] sm:gap-[18px]">
      <span className="text-[14px] font-semibold text-muted-foreground w-[64px] shrink-0">{label}</span>
      <div className="flex flex-wrap gap-[8px]">
        {options.map((option) => {
          const on = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(option.value)}
              className={`rounded-full h-[36px] px-[14px] text-[15px] font-semibold border-[1.5px] transition-colors ${on ? "bg-primary text-primary-foreground border-primary" : "bg-white text-foreground border-foreground/20 hover:border-foreground/60"}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
