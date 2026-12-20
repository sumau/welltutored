import * as React from "react";
import type { EnquiryStep } from "@/lib/enquiry-steps";

// The enquiry steps, each under a 2px rule with "Step 1" above its title.
// Home sets them as three columns; /enquire stacks them beside the form.
export function EnquiryStepList({
  steps,
  columns = false,
  testId,
  className = "",
}: {
  steps: EnquiryStep[];
  columns?: boolean;
  testId?: string;
  className?: string;
}) {
  return (
    <ol
      className={`list-none p-0 m-0 grid ${columns ? "grid-cols-1 md:grid-cols-3 gap-[28px] md:gap-[40px]" : "grid-cols-1 gap-[24px]"} ${className}`}
      data-testid={testId}
    >
      {steps.map(({ title, text }, index) => (
        <li key={title} className="entry-rule pt-[18px]">
          <span className="block text-[15px] text-muted-foreground mb-[6px]">Step {index + 1}</span>
          <b className="block text-[20px] font-semibold mb-[6px]">{title}</b>
          <span className="text-muted-foreground text-[16px] leading-[1.55]">{text}</span>
        </li>
      ))}
    </ol>
  );
}
