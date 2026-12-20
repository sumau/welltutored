import * as React from "react";

// The mark inside the round logo disc: two hand-drawn ticks that make a "w",
// thick on the downstroke and thin on the flick up, as a teacher marks work.
// It draws in currentColor, so the disc around it sets its colour. The disc
// is decoration beside the "well tutored" wordmark, so it is hidden from
// screen readers.
//
// `small` thickens the strokes for discs under about 32px, where the thin
// flicks would otherwise fade.
export function LogoMark({ small = false }: { small?: boolean }) {
  const down = small ? 4.4 : 3.8;
  const up = small ? 3 : 2.2;
  return (
    <svg
      viewBox="0.5 -0.8 40 40"
      className="w-full h-full"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8.5 19.5 L13 26" strokeWidth={down} />
      <path d="M13 26 Q15.5 19 19.5 15" strokeWidth={up} />
      <path d="M18.5 19.5 L23 26" strokeWidth={down} />
      <path d="M23 26 Q26.5 17 32.5 11.5" strokeWidth={up} />
    </svg>
  );
}
