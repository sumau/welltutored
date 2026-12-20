import * as React from "react";
import { Link } from "wouter";
import { Atom, BookOpen, Brain, Calculator, FlaskConical, Globe, Landmark, Languages, Music, type LucideIcon } from "lucide-react";
import type { Tutor } from "@/client";
import { intakeLabels, intakePillClasses, intakePillDotClasses } from "@/lib/intake";

// PROTOTYPE (#200): one icon per seed tutor, hard-coded by slug. The real
// build stores the Owner's pick on the tutor.
const prototypeIcons: Record<string, LucideIcon> = {
  "maya-shah": BookOpen,
  "sophie-williams": FlaskConical,
  "amina-patel": Brain,
  "clara-montgomery-abernethy": Landmark,
  "nora-lewis": Atom,
  "fill-1": Calculator,
  "fill-2": Languages,
  "fill-3": Globe,
  "fill-4": Music,
};

// Her subject's icon: on her Home tile and beside her name on her profile.
export function tutorIcon(slug: string): LucideIcon {
  return prototypeIcons[slug] ?? BookOpen;
}

// PROTOTYPE (#200): `?fill=9` pads the seed tutors with made-up ones, to see
// a full 3×3 grid and longer names. Never past nine.
const fillers: Array<Pick<Tutor, "name" | "firstName" | "qualification" | "tint" | "intake">> = [
  { name: "Harriet Okonkwo-Fairweather", firstName: "Harriet", qualification: "MMath, Mathematics", tint: "#9FB4D6", intake: "accepting" },
  { name: "Lucía Fernández", firstName: "Lucía", qualification: "BA (Hons), Modern Languages", tint: "#C9B37E", intake: "limited" },
  { name: "Priya Raman", firstName: "Priya", qualification: "BA (Hons), Geography", tint: "#A9C49A", intake: "accepting" },
  { name: "Ellie Moore", firstName: "Ellie", qualification: "BMus, Music", tint: "#D4A3B8", intake: "full" },
];

export function withPrototypeFill(tutors: Tutor[]): Tutor[] {
  const wanted = Number(new URLSearchParams(window.location.search).get("fill") ?? 0);
  const shown = tutors.slice(0, 9);
  for (let i = 0; shown.length < Math.min(wanted, 9) && i < fillers.length; i++) {
    shown.push({ ...shown[0], ...fillers[i], id: -1 - i, slug: `fill-${i + 1}` });
  }
  return shown;
}

// Each note rests at its own slight angle, as if laid on a desk.
const restAngles = ["-1.4deg", "1deg", "-0.6deg", "1.3deg", "-1deg", "0.5deg", "-1.2deg", "0.8deg", "-0.4deg"];

// A tutor's tile on Home: a small ruled note in her tint, at a slight angle.
// Her intake straddles the top edge like a label (a dot below lg), as on the
// note cards. Her name alone heads the note above the heavy rule; her
// subject's icon starts her qualification on the faint rules beneath. The
// heading is at least two name lines tall, so the heavy rules of a row line
// up. The whole note opens her profile.
export function TutorTile({ tutor, href, testId, index = 0 }: { tutor: Tutor; href: string; testId?: string; index?: number }) {
  const Icon = tutorIcon(tutor.slug);
  return (
    <Link
      href={href}
      className="note-card tutor-note relative flex flex-col w-full p-[8px] lg:p-[12px] min-h-[72px] lg:min-h-[142px]"
      style={{ "--tint": tutor.tint, "--rest": restAngles[index % restAngles.length] } as React.CSSProperties}
      data-testid={testId}
      aria-label={`${tutor.name}, ${tutor.qualification}. ${intakeLabels[tutor.intake]}.`}
    >
      <span className={`absolute top-[-11px] right-[10px] hidden lg:inline-flex items-center gap-[6px] rounded-full h-[22px] px-[8px] text-[12px] font-semibold leading-none whitespace-nowrap ${intakePillClasses[tutor.intake]}`} aria-hidden="true">
        <span className={`w-[7px] h-[7px] rounded-full ${intakePillDotClasses[tutor.intake]}`} />
        {intakeLabels[tutor.intake]}
      </span>
      <span className={`lg:hidden absolute top-[-5px] right-[8px] w-[10px] h-[10px] rounded-full border-[1.5px] border-white ${intakePillDotClasses[tutor.intake]}`} aria-hidden="true" />
      <div className="tutor-note-head flex flex-col justify-end min-h-[34px] lg:min-h-[50px]" aria-hidden="true">
        <b className="block font-bold tracking-[-0.02em] leading-[1.1] text-[13px] [overflow-wrap:anywhere] lg:hidden">{tutor.name}</b>
        <b className="hidden lg:block font-bold tracking-[-0.03em] leading-[1.08] text-[17px] [text-wrap:balance] [overflow-wrap:anywhere]">{tutor.name}</b>
      </div>
      <div className="tutor-note-lines flex-1" aria-hidden="true">
        <span className="block text-[11px] lg:text-[12.5px] text-foreground/80">
          <Icon className="inline-block align-[-2px] mr-[4px] w-[12px] h-[12px] lg:w-[15px] lg:h-[15px]" strokeWidth={1.8} aria-hidden="true" />
          {tutor.qualification}
        </span>
      </div>
    </Link>
  );
}
