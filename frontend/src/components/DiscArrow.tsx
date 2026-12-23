import * as React from "react";
import { ArrowRight } from "lucide-react";

// The indigo disc with a white arrow in the bottom right corner of a card that
// opens a page, since a phone never sees the hover lift. The card must be
// positioned, and keep its last lines clear of the disc, which is as tall as
// one line of a tutor card so it never reaches the line above.
export function DiscArrow() {
  return (
    <span
      className="absolute right-[14px] bottom-[14px] flex items-center justify-center w-[26px] h-[26px] rounded-full bg-primary text-primary-foreground"
      aria-hidden="true"
      data-testid="disc-arrow"
    >
      <ArrowRight size={16} strokeWidth={3} />
    </span>
  );
}
