import * as React from "react";
import { ArrowRight } from "lucide-react";

// The indigo disc with a white arrow in the bottom right corner of a card that
// opens a page, since a phone never sees the hover lift. The card must be
// positioned, and keep its last lines clear of the disc.
export function DiscArrow() {
  return (
    <span
      className="absolute right-[14px] bottom-[14px] flex items-center justify-center w-[30px] h-[30px] rounded-full bg-primary text-primary-foreground"
      aria-hidden="true"
      data-testid="disc-arrow"
    >
      <ArrowRight size={18} strokeWidth={3} />
    </span>
  );
}
