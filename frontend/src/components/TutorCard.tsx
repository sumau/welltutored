import type * as React from "react";
import { Link } from "wouter";
import type { Tutor } from "@/client";
import { DiscArrow } from "@/components/DiscArrow";
import { SubjectsWithIcons } from "@/components/SubjectsWithIcons";
import { subjectsLine } from "@/lib/subjects";
import { intakeLabels, intakePillClasses, intakePillDotClasses } from "@/lib/intake";

// Each note card rests at its own slight angle, as if laid on a desk.
export const CARD_REST = ["-1.5deg", "1deg", "-0.5deg", "1.5deg", "-1deg"];

// On Home the tutors' cards lean further. Neighbours lean opposite ways, so
// the list has an even number of angles.
export const HOME_CARD_REST = ["-2.5deg", "2deg", "-1.5deg", "2.5deg", "-2deg", "1.5deg"];

// A tutor's landscape note card in her tint: her intake stuck on its top edge,
// then ruled lines: her name, her subjects, where she studied and her whole
// summary (each wraps rather than being cut short), with a blank rule before
// the summary. A card is as tall as its words, with room for at least three
// lines of summary. With `href` it opens that page, and an indigo disc with an
// arrow in the bottom right corner says so, since a phone never sees the hover
// lift; without, it only shows who she is. With `showIcons`, as on Home,
// each subject has its icon beside it.
export function TutorCard({
  tutor,
  rest,
  href,
  onClick,
  className = "",
  showIcons = false,
  testId,
}: {
  tutor: Tutor;
  rest: string;
  href?: string;
  // Runs before the link is followed; preventing the default stays put.
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  className?: string;
  showIcons?: boolean;
  testId?: string;
}) {
  const body = (
    <>
      {/* The pill straddles the card's top edge, like a label. */}
      <span
        className={`absolute top-[-13px] right-[18px] inline-flex items-center gap-[8px] rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none ${intakePillClasses[tutor.intake]}`}
      >
        <span
          className={`w-[8px] h-[8px] rounded-full ${intakePillDotClasses[tutor.intake]}`}
          aria-hidden="true"
        />
        {intakeLabels[tutor.intake]}
      </span>
      <h3 className="note-card-head m-0 pb-[10px] text-[clamp(26px,2.2vw,30px)] leading-[1] tracking-[-0.04em] font-bold [text-wrap:balance]">
        {tutor.name}
      </h3>
      <div className="note-card-body flex-1 text-[15px] [--rule:26px]">
        <b className="block text-[17px] font-bold [text-wrap:balance]">
          {showIcons ? (
            <SubjectsWithIcons
              subjects={tutor.subjects}
              iconSize={18}
              strokeWidth={2.25}
              gapClass="gap-x-[9px]"
            />
          ) : (
            subjectsLine(tutor.subjects)
          )}
        </b>
        <span className="block text-[13px] font-medium">
          {tutor.university}, {tutor.qualification}
        </span>
        <p className="m-0 mt-[26px] min-h-[78px]">
          {tutor.profileSummary}
          {/* A space after the last word keeps the end of the last line clear
              for the arrow, so the summary never runs under it. */}
          {href && <span className="inline-block w-[40px] h-px" aria-hidden="true" />}
        </p>
      </div>
      {href && <DiscArrow />}
    </>
  );
  const props = {
    className: `note-card relative flex flex-col px-[20px] pt-[20px] pb-[14px] ${className}`,
    style: { "--tint": tutor.tint, "--rest": rest } as React.CSSProperties,
    "data-testid": testId,
  };
  return href ? (
    <Link href={href} onClick={onClick} {...props}>
      {body}
    </Link>
  ) : (
    <div {...props}>{body}</div>
  );
}
