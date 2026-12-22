import {
  Atom,
  BookOpen,
  Brain,
  Briefcase,
  Calculator,
  Code,
  Dna,
  Flame,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  Microscope,
  Palette,
  Scale,
  ScrollText,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

// One icon for each subject on the backend's list, which subject-icons.test.ts
// checks. The languages share one, and so do Maths and Further Maths.
const SUBJECT_ICONS = new Map<string, LucideIcon>([
  ["Arabic", Languages],
  ["Art", Palette],
  ["Biology", Dna],
  ["Business", Briefcase],
  ["Chemistry", FlaskConical],
  ["Classical Arabic", Languages],
  ["Computer Science", Code],
  ["Economics", TrendingUp],
  ["English", BookOpen],
  ["French", Languages],
  ["Further Maths", Calculator],
  ["Geography", Globe],
  ["History", ScrollText],
  ["Law", Scale],
  ["Maths", Calculator],
  ["Physics", Atom],
  ["Politics", Landmark],
  ["Psychology", Brain],
  ["Religious Studies", Flame],
  ["Science", Microscope],
  ["Sociology", Users],
  ["Spanish", Languages],
]);

/** A subject's icon, or none if it isn't on the list. */
export function subjectIcon(subject: string): LucideIcon | undefined {
  return SUBJECT_ICONS.get(subject);
}
