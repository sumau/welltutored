import * as React from "react";
import { FormControl } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { chooseSubject, MAX_TUTOR_SUBJECTS, useSubjects } from "@/lib/subjects";

const POSITIONS = ["Main subject", "Second subject", "Third subject"];
// No option can have the value "", so clearing needs one of its own.
const NONE = "none";

// A Tutor's subjects, in order: one dropdown for each she has, and one more
// until she has three. The first carries the field's label, error and focus.
export function SubjectPicker({
  value,
  onChange,
  ref,
}: {
  value: string[];
  onChange: (subjects: string[]) => void;
  ref?: React.Ref<HTMLButtonElement>;
}) {
  const subjects = useSubjects();
  const shown = Math.min(value.length + 1, MAX_TUTOR_SUBJECTS);

  return (
    <div className="space-y-2">
      {POSITIONS.slice(0, shown).map((label, position) => {
        const chosen = value[position];
        const trigger = (
          <SelectTrigger
            ref={position === 0 ? ref : undefined}
            aria-label={label}
            className="rounded-none border-border bg-transparent shadow-none h-10"
            data-testid={`subject-${position + 1}`}
          >
            <SelectValue placeholder={position === 0 ? "Choose your main subject" : "Add another (optional)"} />
          </SelectTrigger>
        );
        return (
          <Select
            key={position}
            value={chosen ?? ""}
            onValueChange={(choice) => onChange(chooseSubject(value, position, choice === NONE ? null : choice))}
          >
            {position === 0 ? <FormControl>{trigger}</FormControl> : trigger}
            <SelectContent className="rounded-none border-border shadow-md">
              {chosen && (
                <SelectItem value={NONE} className="rounded-none text-muted-foreground">
                  Remove {chosen}
                </SelectItem>
              )}
              {subjects
                .filter((subject) => chosen || !value.includes(subject))
                .map((subject) => (
                  <SelectItem key={subject} value={subject} className="rounded-none">
                    {subject}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        );
      })}
    </div>
  );
}
