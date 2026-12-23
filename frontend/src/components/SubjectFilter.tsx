import * as React from "react";
import { ChevronDown } from "lucide-react";

// The subject dropdown on Home and What's on. With fewer than two subjects
// there is nothing to choose between, so it isn't shown.
export function SubjectFilter({
  offered,
  subject,
  onChoose,
  status,
  widthClassName = "max-w-[260px]",
  className = "",
}: {
  offered: string[];
  subject: string | null;
  onChoose: (subject: string | null) => void;
  /** What the choice left on the page, for screen readers. */
  status: string;
  /** How wide it may grow. Home's sits in a 320px column on a laptop. */
  widthClassName?: string;
  className?: string;
}) {
  if (offered.length < 2) return null;
  return (
    <div className={`relative flex items-center w-full ${widthClassName} ${className}`}>
      <select
        className="h-[46px] w-full appearance-none rounded-[10px] border border-input bg-card pl-3.5 pr-12 text-[16px] text-foreground cursor-pointer focus:border-foreground outline-none transition-colors"
        aria-label="Filter by subject"
        value={subject ?? ""}
        onChange={(event) => onChoose(event.target.value || null)}
        data-testid="subject-filter"
      >
        <option value="">All subjects</option>
        {offered.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute right-4 text-foreground" aria-hidden="true" />
      <span className="sr-only" role="status">{subject ? status : ""}</span>
    </div>
  );
}
