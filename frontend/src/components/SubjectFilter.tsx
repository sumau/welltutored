import * as React from "react";
import { PublicSelect } from "@/components/PublicSelect";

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
    <div className={`relative w-full ${widthClassName} ${className}`}>
      <PublicSelect
        className="cursor-pointer"
        aria-label="Filter by subject"
        value={subject ?? ""}
        onChange={(event) => onChoose(event.target.value || null)}
        data-testid="subject-filter"
      >
        <option value="">All subjects</option>
        {offered.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </PublicSelect>
      <span className="sr-only" role="status">
        {subject ? status : ""}
      </span>
    </div>
  );
}
