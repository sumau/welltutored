import * as React from "react";
import type { EnquiryStep } from "@/lib/enquiry-steps";

// The enquiry steps. As columns, for Home, they are centred under a large
// numeral; otherwise they stack, each under a 2px rule with "Step 1" on top.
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
      className={`list-none p-0 m-0 grid ${columns ? "grid-cols-1 md:grid-cols-3 gap-[48px] md:gap-[40px]" : "grid-cols-1 gap-[24px]"} ${className}`}
      data-testid={testId}
    >
      {steps.map(({ title, text }, index) => (
        <li key={title} className={columns ? "text-center" : "entry-rule pt-[18px]"}>
          <span
            className={
              columns
                ? "block text-[64px] leading-none tracking-[-0.03em] mb-[16px]"
                : "block text-[15px] text-muted-foreground mb-[6px]"
            }
          >
            <span className={columns ? "sr-only" : undefined}>Step </span>
            {index + 1}
          </span>
          <b className="block text-[20px] font-semibold mb-[6px]">{title}</b>
          <span className="block max-w-[19em] mx-auto text-muted-foreground text-[16px] leading-[1.55] [text-wrap:balance]">
            {text}
          </span>
        </li>
      ))}
    </ol>
  );
}
