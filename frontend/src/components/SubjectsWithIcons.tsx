import * as React from "react";
import { subjectIcon } from "@/lib/subject-icons";

// A Tutor's subjects in her order, each with its icon just before it, as on
// Home's cards and her profile. Commas are there for screen readers only.
export function SubjectsWithIcons({
  subjects,
  iconSize,
  strokeWidth,
}: {
  subjects: string[];
  iconSize: number;
  strokeWidth: number;
}) {
  return (
    <span className="relative flex flex-wrap gap-x-[14px]" data-testid="subject-icons">
      {subjects.map((subject, index) => {
        const Icon = subjectIcon(subject);
        return (
          <span className="flex items-center gap-[6px]" key={subject}>
            {/* Pulled left by the icon's own padding, to line up with the text below. */}
            {Icon && <Icon className="shrink-0 -ml-[1.5px]" size={iconSize} strokeWidth={strokeWidth} aria-hidden="true" />}
            <span>{subject}{index < subjects.length - 1 && <span className="sr-only">, </span>}</span>
          </span>
        );
      })}
    </span>
  );
}
