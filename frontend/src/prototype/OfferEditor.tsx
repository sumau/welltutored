import * as React from "react";
import { Link } from "wouter";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { intakePillDotClasses } from "@/lib/intake";
import { ClassCard } from "./ClassCard";
import { ServiceLine } from "./TutorOffers";
import {
  classes as allClasses,
  hasEnded,
  isDatedKind,
  kindOrder,
  kinds,
  placesLabels,
  services as allServices,
  tutorBySlug,
  type Intake,
  type Kind,
  type ProtoClass,
  type Service,
} from "./fixture";

// PROTOTYPE: the Workspace "What you offer" section. A Tutor ticks the kinds
// she offers (at most one each). The site-wide description shows as help, so
// she only adds a note in her own words, and for one-to-one and pair her
// length and price. Under each ticked dated kind are its Classes, each with
// its own details, edited in place, with Duplicate for a rerun. In the real
// build the Class editor is its own page; here it opens inline. Everything
// lives in local state; nothing is saved.

const TUTOR = "sophie-williams";
const LENGTHS = [30, 45, 60, 75, 90, 105, 120, 150, 180];

const startingServices = Object.fromEntries(
  allServices.filter((s) => s.tutorSlug === TUTOR).map((s) => [s.kind, s]),
) as Partial<Record<Kind, Service>>;
const startingClasses = allClasses.filter((c) => c.tutorSlug === TUTOR);

export default function OfferEditor() {
  const tutor = tutorBySlug(TUTOR)!;
  const [ticked, setTicked] = React.useState(startingServices);
  const [classes, setClasses] = React.useState<ProtoClass[]>(startingClasses);
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const toggle = (kind: Kind) => {
    if (ticked[kind]) {
      const theirs = classes.filter((c) => c.kind === kind);
      if (theirs.length > 0 && !window.confirm(`Unticking ${kinds[kind].plural.toLowerCase()} also deletes its ${theirs.length} ${theirs.length === 1 ? "class" : "classes"}, past ones included. Carry on?`)) return;
      setClasses((all) => all.filter((c) => c.kind !== kind));
      setTicked(({ [kind]: _, ...rest }) => rest);
    } else {
      const dated = isDatedKind(kind);
      setTicked((all) => ({ ...all, [kind]: { tutorSlug: TUTOR, kind, ...(dated ? {} : { minutes: 60, price: 50 }) } }));
    }
  };
  const updateService = (kind: Kind, patch: Partial<Service>) =>
    setTicked((all) => ({ ...all, [kind]: { ...all[kind]!, ...patch } }));

  const updateClass = (id: string, patch: Partial<ProtoClass>) =>
    setClasses((all) => all.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const addClass = (kind: Kind, from?: ProtoClass) => {
    const fresh: ProtoClass = from
      ? { ...from, id: `new-${Date.now()}`, startsAt: "", endsAt: undefined, places: "accepting" }
      : { id: `new-${Date.now()}`, tutorSlug: TUTOR, kind, title: "", description: "", subject: "", level: "", minutes: kind === "mock" ? 105 : 60, meetings: kind === "topic-block" ? 3 : kind === "course" ? 4 : 1, price: 15, startsAt: "", places: "accepting" };
    setClasses((all) => [...all, fresh]);
    setEditingId(fresh.id);
  };

  return (
    <main className="flex-1 bg-secondary/60">
      <div className="max-w-[1150px] mx-auto w-full px-6 md:px-[30px] py-[40px] md:py-[56px]">
        <p className="m-0 mb-[10px] text-[13px] text-muted-foreground">Prototype of a Workspace section · signed in as {tutor.name}</p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-[18px] mb-[32px]">
          <div>
            <h1 className="text-[clamp(32px,4vw,44px)] leading-[1.05] tracking-[-0.03em] font-bold m-0 mb-[10px]">What you offer</h1>
            <p className="m-0 max-w-[40em] text-[16px] leading-[1.6] text-muted-foreground">
              Tick each way you teach. We explain what each one is on your profile and on{" "}
              <Link href="/prototype/ways-to-learn" className="font-semibold text-foreground underline underline-offset-4">Ways to learn</Link>
              , so you only add what's particular to you. Classes you add go on What's on for families to ask for a place.
            </p>
          </div>
          <Link href={`/prototype/tutors/${TUTOR}`} className="text-[15px] font-semibold underline underline-offset-4 w-fit shrink-0">
            See your profile
          </Link>
        </div>

        <ul role="list" className="list-none m-0 p-0 grid gap-[16px]">
          {kindOrder.map((kind) => {
            const service = ticked[kind];
            const dated = isDatedKind(kind);
            const theirs = classes.filter((c) => c.kind === kind).sort((a, b) => (a.startsAt || "9").localeCompare(b.startsAt || "9"));
            return (
              <li key={kind} className="paper-sheet">
                <label className="flex items-start gap-[14px] px-[22px] py-[18px] cursor-pointer">
                  <input type="checkbox" className="mt-[3px] w-[20px] h-[20px] shrink-0 accent-[hsl(var(--primary))]" checked={Boolean(service)} onChange={() => toggle(kind)} />
                  <span className="flex-1 min-w-0">
                    <b className="block text-[17px]">{kinds[kind].plural}</b>
                    <span className="block text-[14px] leading-[1.5] text-muted-foreground">
                      {service ? kinds[kind].description : kinds[kind].short}
                    </span>
                  </span>
                  {service && dated && (
                    <span className="text-[14px] font-semibold text-muted-foreground shrink-0">
                      {theirs.length} {theirs.length === 1 ? "class" : "classes"}
                    </span>
                  )}
                </label>

                {service && (
                  <div className="border-t border-border px-[22px] py-[20px] grid grid-cols-1 gap-[20px]">
                    <div className="grid gap-[16px] content-start">
                      <Field label="In your own words (optional)" hint="Anything particular to how you do it. Keep it general: each class gets its own description.">
                        <Textarea
                          className="bg-white rounded-[10px] min-h-[76px] text-[15px] md:text-[15px]"
                          value={service.note ?? ""}
                          placeholder={dated ? "e.g. Never more than six students." : "e.g. Built around the topics that feel hardest."}
                          onChange={(e) => updateService(kind, { note: e.target.value || undefined })}
                        />
                      </Field>
                      {!dated && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px] items-start">
                          <Field label="Length">
                            <select className={`${fieldClass} border border-input px-3`} value={service.minutes} onChange={(e) => updateService(kind, { minutes: Number(e.target.value) })}>
                              {LENGTHS.map((m) => <option key={m} value={m}>{m} minutes</option>)}
                            </select>
                          </Field>
                          <PriceFields price={service.price ?? null} label="Price per lesson" onChange={(price) => updateService(kind, { price })} />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="m-0 mb-[10px] text-[13px] font-semibold text-muted-foreground">On your profile</p>
                      <div className="rounded-[10px] bg-white border border-border px-[16px]">
                        <ServiceLine service={service} tutorFull={false} dateCount={theirs.filter((c) => c.startsAt && !hasEnded(c)).length} preview />
                      </div>
                    </div>

                    {dated && (
                      <div className="border-t border-border pt-[18px]">
                        <b className="block text-[15px] mb-[10px]">Your {kinds[kind].plural.toLowerCase()}</b>
                        {theirs.length === 0 && (
                          <p className="m-0 mb-[12px] text-[14px] text-muted-foreground">
                            None yet. {kinds[kind].plural} still show on your profile, as "Nothing scheduled just now".
                          </p>
                        )}
                        <ul role="list" className="list-none m-0 p-0 grid gap-[8px] mb-[14px]">
                          {theirs.map((c) => (
                            <li key={c.id} className="rounded-[10px] border border-border bg-white">
                              <ClassRow
                                item={c}
                                editing={editingId === c.id}
                                onEdit={() => setEditingId(editingId === c.id ? null : c.id)}
                                onDuplicate={() => addClass(kind, c)}
                                onDelete={() => {
                                  if (!window.confirm(`Delete "${c.title || "this class"}"? Tell anyone booked yourself.`)) return;
                                  setClasses((all) => all.filter((x) => x.id !== c.id));
                                }}
                              />
                              {editingId === c.id && (
                                <ClassForm item={c} tint={tutor.tint} onChange={(patch) => updateClass(c.id, patch)} onDone={() => setEditingId(null)} />
                              )}
                            </li>
                          ))}
                        </ul>
                        <button type="button" onClick={() => addClass(kind)} className="inline-flex items-center gap-2 text-[14px] font-semibold underline underline-offset-4">
                          <Plus size={14} /> Add a {kinds[kind].label.toLowerCase()}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-[20px] mb-0 text-[13px] text-muted-foreground">Prototype: changes aren't saved.</p>
      </div>
    </main>
  );
}

const fieldClass = "bg-white rounded-[10px] h-[42px] text-[15px] md:text-[15px]";

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="grid gap-[6px] text-[14px] font-semibold">
      {label}
      {children}
      {hint && <span className="font-normal text-[13px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

function PriceFields({ price, label, onChange }: { price: number | null; label: string; onChange: (price: number | null) => void }) {
  return (
    <>
      <Field label={label}>
        <div className="flex items-center gap-[8px]">
          <span className="text-[15px]">£</span>
          <Input className={fieldClass} type="number" min={0} disabled={price === null} value={price ?? ""} onChange={(e) => onChange(Number(e.target.value))} />
        </div>
      </Field>
      <label className="flex items-center gap-[10px] text-[14px] font-semibold sm:mt-[30px]">
        <input type="checkbox" className="w-[18px] h-[18px] accent-[hsl(var(--primary))]" checked={price === null} onChange={(e) => onChange(e.target.checked ? null : 15)} />
        Free
      </label>
    </>
  );
}

function ClassRow({ item, editing, onEdit, onDuplicate, onDelete }: { item: ProtoClass; editing: boolean; onEdit: () => void; onDuplicate: () => void; onDelete: () => void }) {
  const ended = item.startsAt && hasEnded(item);
  return (
    <div className={`flex flex-wrap items-center gap-x-[16px] gap-y-[6px] px-[16px] py-[12px] ${ended ? "text-muted-foreground" : ""}`}>
      <span className="w-[120px] shrink-0 text-[14px] font-semibold tabular-nums">
        {item.startsAt ? format(parseISO(item.startsAt), "EEE d MMM yyyy") : "No date yet"}
      </span>
      <span className="flex-1 min-w-[160px] text-[15px] font-semibold truncate">{item.title || "Untitled class"}</span>
      <span className="inline-flex items-center gap-[7px] text-[13px] font-semibold">
        <span className={`w-[8px] h-[8px] rounded-full ${ended ? "bg-foreground/40" : intakePillDotClasses[item.places]}`} aria-hidden="true" />
        {ended ? "Took place" : placesLabels[item.places]}
      </span>
      <span className="flex items-center gap-[4px]">
        <IconButton label={editing ? "Close" : "Edit"} onClick={onEdit}><Pencil size={15} /></IconButton>
        <IconButton label="Duplicate" onClick={onDuplicate}><Copy size={15} /></IconButton>
        <IconButton label="Delete" onClick={onDelete}><Trash2 size={15} /></IconButton>
      </span>
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-[6px] rounded-full px-[10px] py-[6px] text-[13px] font-semibold hover:bg-secondary">
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function ClassForm({ item, tint, onChange, onDone }: { item: ProtoClass; tint: string; onChange: (patch: Partial<ProtoClass>) => void; onDone: () => void }) {
  const tutor = tutorBySlug(item.tutorSlug)!;
  const several = item.meetings > 1;
  return (
    <div className="border-t border-border px-[16px] py-[18px] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-[28px]">
      <div className="grid gap-[16px] content-start">
        <Field label="Title">
          <Input className={fieldClass} value={item.title} placeholder={item.kind === "mock" ? "GCSE Maths Paper 1" : "What is it on?"} onChange={(e) => onChange({ title: e.target.value })} />
        </Field>
        <Field label="Description" hint={several ? "What it covers, who it's for, and the date of each lesson." : "What it covers and who it's for. Parents and students read this together."}>
          <Textarea className="bg-white rounded-[10px] min-h-[96px] text-[15px] md:text-[15px]" value={item.description} onChange={(e) => onChange({ description: e.target.value })} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
          <Field label="Subject">
            <Input className={fieldClass} value={item.subject} placeholder="Maths" onChange={(e) => onChange({ subject: e.target.value })} />
          </Field>
          <Field label="Level">
            <Input className={fieldClass} value={item.level} placeholder="GCSE" onChange={(e) => onChange({ level: e.target.value })} />
          </Field>
          <Field label="Lessons">
            <Input className={fieldClass} type="number" min={1} value={item.meetings} onChange={(e) => onChange({ meetings: Math.max(1, Number(e.target.value)) })} />
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
          <Field label={several ? "First lesson (UK time)" : "Date and time (UK time)"}>
            <Input className={fieldClass} type="datetime-local" value={item.startsAt.slice(0, 16)} onChange={(e) => onChange({ startsAt: e.target.value ? `${e.target.value}:00` : "" })} />
          </Field>
          <Field label="Last lesson (optional)" hint="Keeps it listed until then.">
            <Input className={fieldClass} type="date" min={item.startsAt.slice(0, 10)} value={item.endsAt ?? ""} onChange={(e) => onChange({ endsAt: e.target.value || undefined })} />
          </Field>
          <Field label={several ? "Length of each" : "Length"}>
            <select className={`${fieldClass} border border-input px-3`} value={item.minutes} onChange={(e) => onChange({ minutes: Number(e.target.value) })}>
              {LENGTHS.map((m) => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px] items-start">
          <PriceFields price={item.price} label={several ? "Price for all of them" : "Price per place"} onChange={(price) => onChange({ price })} />
          <Field label="Places">
            <select className={`${fieldClass} border border-input px-3`} value={item.places} onChange={(e) => onChange({ places: e.target.value as Intake })}>
              {(Object.keys(placesLabels) as Intake[]).map((p) => <option key={p} value={p}>{placesLabels[p]}</option>)}
            </select>
          </Field>
        </div>
        <div>
          <button type="button" onClick={onDone} className="rounded-full bg-primary text-primary-foreground text-[15px] font-semibold px-5 py-2.5 hover:bg-primary-border transition-colors">
            Done
          </button>
        </div>
      </div>
      <div>
        <p className="m-0 mb-[22px] text-[13px] font-semibold text-muted-foreground">On What's on</p>
        <div className="p-[22px] pt-[30px] rounded-[3px] bg-secondary/40" style={{ outline: `2px solid ${tint}`, outlineOffset: "-2px" }}>
          <ClassCard
            item={{ ...item, tutor, title: item.title || "Your title", description: item.description || "Your description appears here.", level: item.level || "Level" }}
            preview
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
