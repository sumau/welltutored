import * as React from "react";
import { Link } from "wouter";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { intakePillDotClasses } from "@/lib/intake";
import { ServiceCard } from "./ServiceCard";
import {
  hasEnded,
  isDated,
  isUnderWay,
  placesLabels,
  services as allServices,
  SHORT_DESCRIPTION_MAX,
  titleOf,
  tutorBySlug,
  wayOrder,
  ways,
  type Intake,
  type PriceUnit,
  type Service,
  type Way,
} from "./fixture";

// PROTOTYPE (#182): the Workspace "What you offer" section and the one
// Service editor. Each Service is one offer; the dates sit behind "Runs on
// set dates", so a plain one-to-one stays a short form. Past Services are
// listed separately. Duplicate opens a copy with its dates cleared. In the
// real build the editor is its own page (/workspace/services/new and /:id);
// here it opens inline. Everything lives in local state; nothing is saved.

const TUTOR = "sophie-williams";
const LENGTHS = [30, 45, 60, 75, 90, 105, 120, 150, 180];

const order = (a: Service, b: Service) =>
  wayOrder.indexOf(a.way) - wayOrder.indexOf(b.way) ||
  Number(isDated(a)) - Number(isDated(b)) ||
  (a.startsAt ?? "").localeCompare(b.startsAt ?? "");

export default function ServiceEditor() {
  const tutor = tutorBySlug(TUTOR)!;
  const [list, setList] = React.useState<Service[]>(() => allServices.filter((s) => s.tutorSlug === TUTOR));
  // Services with "Runs on set dates" ticked, start or not.
  const [datedIds, setDatedIds] = React.useState<Set<string>>(() => new Set(list.filter(isDated).map((s) => s.id)));
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const current = list.filter((s) => !hasEnded(s)).sort(order);
  const past = list.filter(hasEnded).sort((a, b) => (b.startsAt ?? "").localeCompare(a.startsAt ?? ""));

  const update = (id: string, patch: Partial<Service>) =>
    setList((all) => all.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const setDated = (id: string, on: boolean) => {
    setDatedIds((ids) => {
      const next = new Set(ids);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
    if (!on) update(id, { startsAt: undefined, endsAt: undefined, meetings: undefined, schedule: undefined });
  };
  const add = (from?: Service) => {
    const id = `new-${Date.now()}`;
    const fresh: Service = from
      ? { ...from, id, startsAt: undefined, endsAt: undefined, places: "accepting" }
      : { id, tutorSlug: TUTOR, way: "one-to-one", minutes: 60, places: "accepting" };
    setList((all) => [...all, fresh]);
    if (from && isDated(from)) setDatedIds((ids) => new Set(ids).add(id));
    setEditingId(id);
  };
  const remove = (s: Service) => {
    if (!window.confirm(`Delete "${titleOf(s)}"?${isDated(s) && !hasEnded(s) ? " Tell anyone booked yourself." : ""}`)) return;
    setList((all) => all.filter((x) => x.id !== s.id));
  };

  const row = (s: Service) => (
    <li key={s.id} className="rounded-[10px] border border-border bg-white">
      <ServiceRow
        item={s}
        editing={editingId === s.id}
        onEdit={() => setEditingId(editingId === s.id ? null : s.id)}
        onDuplicate={() => add(s)}
        onDelete={() => remove(s)}
      />
      {editingId === s.id && (
        <ServiceForm
          item={s}
          dated={datedIds.has(s.id)}
          onDated={(on) => setDated(s.id, on)}
          onChange={(patch) => update(s.id, patch)}
          onDone={() => setEditingId(null)}
          tint={tutor.tint}
        />
      )}
    </li>
  );

  return (
    <main className="flex-1 bg-secondary/60">
      <div className="max-w-[1150px] mx-auto w-full px-6 md:px-[30px] py-[40px] md:py-[56px]">
        <p className="m-0 mb-[10px] text-[13px] text-muted-foreground">Prototype of a Workspace section · signed in as {tutor.name}</p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-[18px] mb-[28px]">
          <div>
            <h1 className="text-[clamp(32px,4vw,44px)] leading-[1.05] tracking-[-0.03em] font-bold m-0 mb-[10px]">What you offer</h1>
            <p className="m-0 max-w-[40em] text-[16px] leading-[1.6] text-muted-foreground">
              Add each thing you offer: a one-to-one, a pair, a mock on a set date. They go live on your profile straight away. Anything with dates also goes on What's on.
              We explain each way to learn on{" "}
              <Link href="/prototype/ways-to-learn" className="font-semibold text-foreground underline underline-offset-4">Ways to learn</Link>.
            </p>
          </div>
          <Link href={`/prototype/tutors/${TUTOR}`} className="text-[15px] font-semibold underline underline-offset-4 w-fit shrink-0">
            See your profile
          </Link>
        </div>

        <ul role="list" className="list-none m-0 p-0 grid gap-[8px] mb-[16px]">
          {current.map(row)}
        </ul>
        <button type="button" onClick={() => add()} className="rounded-full bg-primary text-primary-foreground text-[15px] font-semibold px-5 py-2.5 hover:bg-primary-border transition-colors inline-flex items-center gap-2">
          <Plus size={16} /> Add something you offer
        </button>

        {past.length > 0 && (
          <section className="mt-[44px]" aria-labelledby="past-heading">
            <h2 id="past-heading" className="text-[20px] font-bold m-0 mb-[4px] text-foreground/70">Past</h2>
            <p className="m-0 mb-[14px] text-[14px] text-muted-foreground">Ended, so off What's on. Duplicate one to run it again.</p>
            <ul role="list" className="list-none m-0 p-0 grid gap-[8px]">{past.map(row)}</ul>
          </section>
        )}
        <p className="mt-[24px] mb-0 text-[13px] text-muted-foreground">Prototype: changes aren't saved.</p>
      </div>
    </main>
  );
}

const fieldClass = "bg-white rounded-[10px] h-[42px] text-[15px] md:text-[15px]";
const selectClass = `${fieldClass} border border-input px-3`;

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="grid gap-[6px] text-[14px] font-semibold content-start">
      {label}
      {children}
      {hint && <span className="font-normal text-[13px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

function ServiceRow({ item, editing, onEdit, onDuplicate, onDelete }: { item: Service; editing: boolean; onEdit: () => void; onDuplicate: () => void; onDelete: () => void }) {
  const ended = hasEnded(item);
  const underWay = isUnderWay(item);
  const grey = ended || underWay;
  return (
    <div className={`flex flex-wrap items-center gap-x-[16px] gap-y-[6px] px-[16px] py-[12px] ${ended ? "text-muted-foreground" : ""}`}>
      <span className="w-[130px] shrink-0 text-[14px] font-semibold tabular-nums">
        {item.startsAt ? format(parseISO(item.startsAt), "EEE d MMM yyyy") : "Ongoing"}
      </span>
      <span className="flex-1 min-w-[180px]">
        <span className="block text-[15px] font-semibold truncate">{titleOf(item)}</span>
        {item.title && <span className="block text-[13px] text-muted-foreground">{ways[item.way].label}</span>}
      </span>
      <span className="inline-flex items-center gap-[7px] text-[13px] font-semibold">
        <span className={`w-[8px] h-[8px] rounded-full ${grey ? "bg-foreground/40" : intakePillDotClasses[item.places]}`} aria-hidden="true" />
        {ended ? "Took place" : underWay ? "Under way" : placesLabels[item.places]}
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

function ServiceForm({
  item,
  dated,
  onDated,
  onChange,
  onDone,
  tint,
}: {
  item: Service;
  dated: boolean;
  onDated: (on: boolean) => void;
  onChange: (patch: Partial<Service>) => void;
  onDone: () => void;
  tint: string;
}) {
  const tutor = tutorBySlug(item.tutorSlug)!;
  const way = ways[item.way];
  const free = item.price === 0;
  const endBeforeStart = Boolean(item.startsAt && item.endsAt && item.endsAt < item.startsAt);
  const missingStart = dated && !item.startsAt;

  return (
    <div className="border-t border-border px-[16px] py-[18px] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-[28px]">
      <div className="grid gap-[16px] content-start">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
          <Field label="Way to learn" hint={way.short}>
            <select className={selectClass} value={item.way} onChange={(e) => onChange({ way: e.target.value as Way })}>
              {wayOrder.map((w) => <option key={w} value={w}>{ways[w].label}</option>)}
            </select>
          </Field>
          <Field label="Title (optional)" hint={`Leave it blank to show "${way.plural}".`}>
            <Input className={fieldClass} value={item.title ?? ""} placeholder={item.way === "mock" ? "GCSE Maths Paper 1" : way.plural} onChange={(e) => onChange({ title: e.target.value || undefined })} />
          </Field>
        </div>
        <Field label="Short description" hint={`On the card, in full: what it covers and who it's for. ${(item.note ?? "").length} of ${SHORT_DESCRIPTION_MAX} characters.`}>
          <Textarea className="bg-white rounded-[10px] min-h-[80px] text-[15px] md:text-[15px]" maxLength={SHORT_DESCRIPTION_MAX} value={item.note ?? ""} onChange={(e) => onChange({ note: e.target.value || undefined })} />
        </Field>
        <Field label="Long description (optional)" hint={`Shown under "What happens on the day" when a parent books. Leave it blank and that link doesn't appear.`}>
          <Textarea className="bg-white rounded-[10px] min-h-[120px] text-[15px] md:text-[15px]" value={item.description ?? ""} onChange={(e) => onChange({ description: e.target.value || undefined })} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
          <Field label="Subject (optional)">
            <Input className={fieldClass} value={item.subject ?? ""} placeholder="Maths" onChange={(e) => onChange({ subject: e.target.value || undefined })} />
          </Field>
          <Field label="Level (optional)">
            <Input className={fieldClass} value={item.level ?? ""} placeholder="GCSE" onChange={(e) => onChange({ level: e.target.value || undefined })} />
          </Field>
          <Field label="Length of a lesson">
            <select className={selectClass} value={item.minutes ?? ""} onChange={(e) => onChange({ minutes: e.target.value ? Number(e.target.value) : undefined })}>
              <option value="">Not set</option>
              {LENGTHS.map((m) => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px] items-start">
          <Field label="Price" hint={item.price === undefined ? 'Blank shows "Ask about price".' : undefined}>
            <div className="flex items-center gap-[8px]">
              <span className="text-[15px]">£</span>
              <Input
                className={fieldClass}
                type="number"
                min={0}
                disabled={free}
                value={item.price ?? ""}
                onChange={(e) => onChange(e.target.value === "" ? { price: undefined, priceUnit: undefined } : { price: Number(e.target.value) })}
              />
            </div>
          </Field>
          <Field label="Per">
            <select
              className={selectClass}
              disabled={item.price === undefined || free}
              value={item.priceUnit ?? ""}
              onChange={(e) => onChange({ priceUnit: (e.target.value || undefined) as PriceUnit | undefined })}
            >
              <option value="">Not set</option>
              <option value="per-lesson">per lesson</option>
              <option value="total">in total</option>
            </select>
          </Field>
          <label className="flex items-center gap-[10px] text-[14px] font-semibold sm:mt-[30px]">
            <input type="checkbox" className="w-[18px] h-[18px] accent-[hsl(var(--primary))]" checked={free} onChange={(e) => onChange(e.target.checked ? { price: 0, priceUnit: undefined } : { price: undefined })} />
            Free
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[14px]">
          <Field label="Places">
            <select className={selectClass} value={item.places} onChange={(e) => onChange({ places: e.target.value as Intake })}>
              {(Object.keys(placesLabels) as Intake[]).map((p) => <option key={p} value={p}>{placesLabels[p]}</option>)}
            </select>
          </Field>
          <Field label="Most students (optional)" hint='Shows as "Up to 6 students".'>
            <Input className={fieldClass} type="number" min={1} value={item.maxPlaces ?? ""} onChange={(e) => onChange({ maxPlaces: e.target.value ? Math.max(1, Number(e.target.value)) : undefined })} />
          </Field>
        </div>

        <div className="rounded-[10px] border border-border bg-secondary/40 px-[16px] py-[14px] grid gap-[14px]">
          <label className="flex items-start gap-[12px] cursor-pointer">
            <input type="checkbox" className="mt-[2px] w-[18px] h-[18px] accent-[hsl(var(--primary))]" checked={dated} onChange={(e) => onDated(e.target.checked)} />
            <span>
              <b className="block text-[15px]">Runs on set dates</b>
              <span className="block text-[13px] text-muted-foreground">
                A one-off like a mock, or a run like a topic block. It goes on What's on, and booking closes when it starts. Leave unticked for ongoing lessons people ask about.
              </span>
            </span>
          </label>
          {dated && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[14px]">
              <Field label="Starts (UK time)">
                <Input className={fieldClass} type="datetime-local" value={item.startsAt ?? ""} onChange={(e) => onChange({ startsAt: e.target.value || undefined, ...(e.target.value ? {} : { endsAt: undefined }) })} />
              </Field>
              <Field label="Ends (optional)" hint="For a run. A one-off leaves What's on as it starts.">
                <Input className={fieldClass} type="datetime-local" disabled={!item.startsAt} min={item.startsAt} value={item.endsAt ?? ""} onChange={(e) => onChange({ endsAt: e.target.value || undefined })} />
              </Field>
              <Field label="Number of lessons (optional)">
                <Input className={fieldClass} type="number" min={1} value={item.meetings ?? ""} onChange={(e) => onChange({ meetings: e.target.value ? Math.max(1, Number(e.target.value)) : undefined })} />
              </Field>
              <Field label="When it meets (optional)">
                <Input className={fieldClass} value={item.schedule ?? ""} placeholder="Tuesdays 18:00–19:30" onChange={(e) => onChange({ schedule: e.target.value || undefined })} />
              </Field>
            </div>
          )}
          {missingStart && <p className="m-0 text-[13px] font-semibold text-destructive">Add a start, or untick "Runs on set dates".</p>}
          {endBeforeStart && <p className="m-0 text-[13px] font-semibold text-destructive">The end can't be before the start.</p>}
        </div>

        <div>
          <button type="button" onClick={onDone} disabled={missingStart || endBeforeStart} className="rounded-full bg-primary text-primary-foreground text-[15px] font-semibold px-5 py-2.5 hover:bg-primary-border transition-colors disabled:opacity-50">
            Done
          </button>
        </div>
      </div>

      <div>
        <p className="m-0 mb-[22px] text-[13px] font-semibold text-muted-foreground">{dated ? "On your profile and What's on" : "On your profile"}</p>
        <div className="p-[22px] pt-[30px] rounded-[3px] bg-secondary/40" style={{ outline: `2px solid ${tint}`, outlineOffset: "-2px" }}>
          <ServiceCard item={{ ...item, tutor }} showTutor={false} preview className="w-full" />
        </div>
      </div>
    </div>
  );
}
