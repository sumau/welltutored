import * as React from "react";

// The mark inside the round logo disc: two hand-drawn ticks that make a "w",
// as a teacher marks work. The first tick is a step smaller than the second.
// The "w" is one line of even weight, and the last flick leaves the bottom of
// it at full weight and thins to a fine point at the disc's edge, so the svg is
// clipped to a circle. It draws in currentColor, so the disc around it sets
// its colour. The disc is decoration beside the "well tutored" wordmark, so it
// is hidden from screen readers.
//
// A stroke can't taper, so the flick is a filled shape, drawn to meet a line
// WEIGHT wide. `small` thickens the line for discs under about 32px, and
// outlines the flick by the same amount so the two still meet.
const WEIGHT = 3.2;
const SMALL_WEIGHT = 4;

export function LogoMark({ small = false }: { small?: boolean }) {
  const weight = small ? SMALL_WEIGHT : WEIGHT;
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
      <path d="M7.8 19.5 L11.8 26.3 Q13.6 21.6 17 19.5 L22 27" strokeWidth={weight} />
      <path
        d="M20.482 26.494 L22.777 21.910 L25.473 17.497 L28.563 13.463 L32.040 10.012 L34.400 8.146 L36.738 6.298 A0.4 0.4 0 0 1 37.262 6.902 L35.100 8.954 L32.960 10.988 L29.949 14.575 L27.377 18.653 L25.235 23.028 L23.518 27.506 A1.6 1.6 0 0 1 20.482 26.494 Z"
        fill="currentColor"
        strokeWidth={weight - WEIGHT}
      />
    </svg>
  );
}
