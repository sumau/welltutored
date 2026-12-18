import * as React from "react";
import { Link } from "wouter";
import { Plus, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OfferNote } from "./TutorOffers";
import { isDated, kindLabel, kinds, offerings, sessions, tutorBySlug, type Kind, type Level, type Offering } from "./fixture";

// PROTOTYPE: the Workspace screen where a Tutor says what she offers. She adds
// any of the fixed kinds, as many times as she likes (two different group
// classes, say), and writes each in her own words. Dated kinds also carry
// their dates. Everything lives in local state; nothing is saved.

type Draft = Offering & { dates: string[] };

const TUTOR = "sophie-williams";
const LENGTHS = [30, 45, 60, 75, 90, 105, 120, 150, 180];
const LEVELS: Level[] = ["GCSE", "A-level", "GCSE & A-level"];

const starting: Draft[] = offerings
  .filter((o) => o.tutorSlug === TUTOR)
  .map((o) => ({ ...o, dates: sessions.filter((s) => s.offeringId === o.id).map((s) => s.startsAt.slice(0, 16)) }));

export default function OfferEditor() {
  const tutor = tutorBySlug(TUTOR)!;
  const [drafts, setDrafts] = React.useState<Draft[]>(starting);
  const [adding, setAdding] = React.useState(false);
  const [openId, setOpenId] = React.useState<string | null>(starting[0]?.id ?? null);

  const update = (id: string, patch: Partial<Draft>) =>
    setDrafts((all) => all.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const add = (kind: Kind) => {
    // Her own kind starts as dated; she can switch it to "by enquiry".
    const dated = kind === "own" || kinds[kind].booked === "dated";
    const draft: Draft = {
      id: `new-${Date.now()}`,
      tutorSlug: TUTOR,
      kind,
      title: "",
      description: "",
      subject: "Maths",
      level: "GCSE",
      minutes: kind === "mock" ? 105 : 60,
      price: dated ? 15 : 60,
      places: dated ? (kind === "mock" ? 30 : 8) : undefined,
      meetings: kind === "course" ? 4 : undefined,
      ownKind: kind === "own" ? { label: "", booked: "dated" } : undefined,
      dates: [],
    };
    setDrafts((all) => [...all, draft]);
    setOpenId(draft.id);
    setAdding(false);
  };

  return (
    <main className="flex-1 bg-secondary/60">
      <div className="max-w-[1150px] mx-auto w-full px-6 md:px-[30px] py-[40px] md:py-[56px]">
        <p className="m-0 mb-[10px] text-[13px] text-muted-foreground">Prototype of a Workspace page · signed in as {tutor.name}</p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-[18px] mb-[32px]">
          <div>
            <h1 className="text-[clamp(32px,4vw,44px)] leading-[1.05] tracking-[-0.03em] font-bold m-0 mb-[10px]">What you offer</h1>
            <p className="m-0 max-w-[40em] text-[16px] leading-[1.6] text-muted-foreground">
              Add each kind of session you teach, in your own words. Lessons arranged by enquiry show on your profile;
              classes with dates also appear on the classes page for anyone to book.
            </p>
          </div>
          <Link href={`/prototype/tutors/${TUTOR}`} className="text-[15px] font-semibold underline underline-offset-4 w-fit shrink-0">
            See your profile
          </Link>
        </div>

        <ul role="list" className="list-none m-0 p-0 grid gap-[16px]">
          {drafts.map((draft) => (
            <li key={draft.id}>
              <OfferPanel
                draft={draft}
                tint={tutor.tint}
                open={openId === draft.id}
                onToggle={() => setOpenId(openId === draft.id ? null : draft.id)}
                onChange={(patch) => update(draft.id, patch)}
                onRemove={() => setDrafts((all) => all.filter((d) => d.id !== draft.id))}
              />
            </li>
          ))}
        </ul>

        <div className="mt-[24px]">
          {adding ? (
            <div className="paper-sheet p-[22px]">
              <div className="flex items-center justify-between mb-[16px]">
                <b className="text-[18px]">What kind of session?</b>
                <button type="button" onClick={() => setAdding(false)} aria-label="Cancel" className="p-2 -m-2 rounded-full hover:bg-secondary">
                  <X size={18} />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[12px]">
                {(Object.keys(kinds) as Kind[]).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => add(kind)}
                    className="text-left rounded-[10px] border-[1.5px] border-foreground/15 bg-white px-[16px] py-[14px] hover:border-foreground transition-colors"
                  >
                    <b className="block text-[16px] mb-[4px]">{kinds[kind].label}</b>
                    <span className="block text-[14px] leading-[1.45] text-muted-foreground">{kinds[kind].hint}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground text-[16px] font-semibold px-5 py-3 hover:bg-primary-border transition-colors"
            >
              <Plus size={18} /> Add something you offer
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="grid gap-[6px] text-[14px] font-semibold">
      {label}
      {children}
      {hint && <span className="font-normal text-[13px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

const fieldClass = "bg-white rounded-[10px] h-[42px] text-[15px] md:text-[15px]";

function OfferPanel({
  draft,
  tint,
  open,
  onToggle,
  onChange,
  onRemove,
}: {
  draft: Draft;
  tint: string;
  open: boolean;
  onToggle: () => void;
  onChange: (patch: Partial<Draft>) => void;
  onRemove: () => void;
}) {
  const label = kindLabel(draft);
  const dated = isDated(draft);
  const own = draft.kind === "own";
  const panelId = `panel-${draft.id}`;

  return (
    <div className="paper-sheet">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="w-full flex items-center gap-[14px] px-[22px] py-[16px] text-left"
      >
        <span className="w-[12px] h-[12px] rounded-full shrink-0" style={{ backgroundColor: tint }} aria-hidden="true" />
        <span className="flex-1 min-w-0">
          <b className="block text-[17px] truncate">{draft.title || `New ${label.toLowerCase()}`}</b>
          <span className="block text-[14px] text-muted-foreground">
            {label} · {dated ? `${draft.dates.length} ${draft.dates.length === 1 ? "date" : "dates"}` : "by enquiry"}
          </span>
        </span>
        <span className="text-[14px] font-semibold text-muted-foreground">{open ? "Close" : "Edit"}</span>
      </button>

      {open && (
        <div id={panelId} className="border-t border-border px-[22px] py-[22px] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-[32px]">
          <div className="grid gap-[18px]">
            {own && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px] items-start pb-[18px] border-b border-border">
                <Field label="What kind of session is it?" hint="Shown as the label on the card, e.g. Debate club.">
                  <Input className={fieldClass} value={draft.ownKind?.label ?? ""} placeholder="Name it" onChange={(e) => onChange({ ownKind: { booked: draft.ownKind?.booked ?? "dated", label: e.target.value } })} />
                </Field>
                <fieldset className="m-0 p-0 border-0 grid gap-[8px] text-[14px]">
                  <legend className="font-semibold mb-[6px]">How do people book it?</legend>
                  {([["dated", "On dates I set, with a number of places"], ["enquiry", "By sending me an enquiry"]] as const).map(([value, text]) => (
                    <label key={value} className="flex items-center gap-[10px]">
                      <input type="radio" name={`booked-${draft.id}`} className="w-[18px] h-[18px] accent-[hsl(var(--primary))]" checked={draft.ownKind?.booked === value} onChange={() => onChange({ ownKind: { label: draft.ownKind?.label ?? "", booked: value }, places: value === "dated" ? draft.places ?? 8 : draft.places })} />
                      {text}
                    </label>
                  ))}
                </fieldset>
              </div>
            )}
            <Field label="Title">
              <Input className={fieldClass} value={draft.title} placeholder={draft.kind === "mock" ? "Walking-talking mock: GCSE Maths Paper 1" : "What is it called?"} onChange={(e) => onChange({ title: e.target.value })} />
            </Field>
            <Field label="Description" hint="What happens, and who it's for. Parents and students read this together.">
              <Textarea className="bg-white rounded-[10px] min-h-[110px] text-[15px] md:text-[15px]" value={draft.description} onChange={(e) => onChange({ description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
              <Field label="Subject">
                <Input className={fieldClass} value={draft.subject} onChange={(e) => onChange({ subject: e.target.value })} />
              </Field>
              <Field label="Level">
                <select className={`${fieldClass} border border-input px-3`} value={draft.level} onChange={(e) => onChange({ level: e.target.value as Level })}>
                  {LEVELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </Field>
              <Field label={draft.meetings ? "Length of each" : "Length"}>
                <select className={`${fieldClass} border border-input px-3`} value={draft.minutes} onChange={(e) => onChange({ minutes: Number(e.target.value) })}>
                  {LENGTHS.map((m) => <option key={m} value={m}>{m} minutes</option>)}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px] items-start">
              <Field label={dated ? (draft.meetings ? "Price for the course" : "Price per place") : "Price per lesson"}>
                <div className="flex items-center gap-[8px]">
                  <span className="text-[15px]">£</span>
                  <Input className={fieldClass} type="number" min={0} disabled={draft.price === null} value={draft.price ?? ""} onChange={(e) => onChange({ price: Number(e.target.value) })} />
                </div>
              </Field>
              {dated && (
                <>
                  <Field label="Places">
                    <Input className={fieldClass} type="number" min={1} value={draft.places ?? ""} onChange={(e) => onChange({ places: Number(e.target.value) })} />
                  </Field>
                  {draft.kind === "course" ? (
                    <Field label="Sessions in the course">
                      <Input className={fieldClass} type="number" min={2} value={draft.meetings ?? ""} onChange={(e) => onChange({ meetings: Number(e.target.value) })} />
                    </Field>
                  ) : (
                    <label className="flex items-center gap-[10px] text-[14px] font-semibold sm:mt-[30px]">
                      <input type="checkbox" className="w-[18px] h-[18px] accent-[hsl(var(--primary))]" checked={draft.price === null} onChange={(e) => onChange({ price: e.target.checked ? null : 15 })} />
                      Free
                    </label>
                  )}
                </>
              )}
            </div>

            {dated && (
              <fieldset className="border-t border-border pt-[18px] m-0 p-0 min-w-0">
                <legend className="text-[14px] font-semibold mb-[10px] float-left w-full">
                  {draft.kind === "course" ? "Start dates" : "Dates"}
                </legend>
                {draft.dates.length === 0 && (
                  <p className="m-0 mb-[12px] text-[14px] text-muted-foreground">No dates yet. It shows on your profile, but can't be booked until it has one.</p>
                )}
                <ul role="list" className="list-none m-0 p-0 grid gap-[8px] mb-[12px]">
                  {draft.dates.map((date, i) => (
                    <li key={i} className="flex items-center gap-[8px]">
                      <Input
                        type="datetime-local"
                        aria-label={`Date ${i + 1}`}
                        className={`${fieldClass} max-w-[260px]`}
                        value={date}
                        onChange={(e) => onChange({ dates: draft.dates.map((d, j) => (j === i ? e.target.value : d)) })}
                      />
                      <button type="button" aria-label={`Remove date ${i + 1}`} onClick={() => onChange({ dates: draft.dates.filter((_, j) => j !== i) })} className="p-2 rounded-full hover:bg-secondary">
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={() => onChange({ dates: [...draft.dates, "2027-03-01T17:00"] })} className="inline-flex items-center gap-2 text-[14px] font-semibold underline underline-offset-4">
                  <Plus size={14} /> Add a date
                </button>
              </fieldset>
            )}

            <div className="flex justify-between items-center border-t border-border pt-[16px]">
              <button type="button" onClick={onRemove} className="inline-flex items-center gap-2 text-[14px] font-semibold text-destructive hover:underline underline-offset-4">
                <Trash2 size={14} /> Remove
              </button>
              <span className="text-[13px] text-muted-foreground">Prototype: changes aren't saved.</span>
            </div>
          </div>

          <div className="lg:pt-[6px]">
            <p className="m-0 mb-[22px] text-[13px] font-semibold text-muted-foreground">On your profile</p>
            <div className="p-[22px] pt-[30px] rounded-[3px]" style={{ backgroundColor: tint }}>
              <OfferNote
                offering={{ ...draft, title: draft.title || `New ${label.toLowerCase()}`, description: draft.description || "Your description appears here." }}
                rest="0deg"
                tutorFull={false}
                dateCount={draft.dates.length}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
