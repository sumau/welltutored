import * as React from "react";

// The mark inside the round logo disc: two hand-drawn ticks that make a "w",
// thick on the downstroke and thin on the flick up, as a teacher marks work.
// The first tick is a step smaller than the second, its flick runs straight
// into the next downstroke, and the last flick runs out past the disc's edge,
// so the svg is clipped to a circle. It draws in currentColor, so the disc
// around it sets its colour. The disc is decoration beside the "well tutored"
// wordmark, so it is hidden from screen readers.
//
// `small` thickens the strokes for discs under about 32px, where the thin
// flicks would otherwise fade.
export function LogoMark({ small = false }: { small?: boolean }) {
  const down = small ? 4.4 : 3.8;
  const up = small ? 3 : 2.2;
  return (
    <svg
      viewBox="0 0 40 40"
      className="w-full h-full"
      style={{ clipPath: "circle(50%)" }}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M7.8 19.5 L11.8 26.3" strokeWidth={down} />
      <path d="M11.8 26.3 Q13.6 21.6 17 19.5" strokeWidth={up} />
      <path d="M17 19.5 L22 27" strokeWidth={down} />
      <path d="M22 27 Q25.5 16.5 32.5 10.5 L37 6.6" strokeWidth={up} />
    </svg>
  );
}
