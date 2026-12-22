import * as React from "react";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import type { Tutor } from "@/client";
import { subjectIcon } from "@/lib/subject-icons";
import { subjectsLine } from "@/lib/subjects";
import { intakeLabels, intakePillClasses, intakePillDotClasses } from "@/lib/intake";

// Each note card rests at its own slight angle, as if laid on a desk.
export const CARD_REST = ["-1.5deg", "1deg", "-0.5deg", "1.5deg", "-1deg"];

// A tutor's landscape note card in her tint: her intake stuck on its top edge,
// then ruled lines: her name, her subjects, where she studied (each wraps
// rather than being cut short), a blank rule and four of her summary. Cards in
// a row stretch to the tallest. With `href` it opens that page, and an arrow
// in the bottom right corner says so, since a phone never sees the hover lift;
// without, it only shows who she is. With `showIcons`, as on Home, each
// subject has its icon beside it.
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
      <span className={`absolute top-[-13px] right-[18px] inline-flex items-center gap-[8px] rounded-full h-[26px] px-[11px] text-[14px] font-semibold leading-none ${intakePillClasses[tutor.intake]}`}>
        <span className={`w-[8px] h-[8px] rounded-full ${intakePillDotClasses[tutor.intake]}`} aria-hidden="true" />
        {intakeLabels[tutor.intake]}
      </span>
      <h3 className="note-card-head m-0 pb-[10px] text-[clamp(26px,2.2vw,30px)] leading-[1] tracking-[-0.04em] font-bold [text-wrap:balance]">{tutor.name}</h3>
      <div className="note-card-body flex-1 text-[15px] [--rule:26px]">
        {showIcons ? (
          <b className="flex flex-wrap gap-x-[14px] text-[17px] font-bold" data-testid="subject-icons">
            {tutor.subjects.map((subject, index) => {
              const Icon = subjectIcon(subject);
              return (
                <span className="flex items-center gap-[6px]" key={subject}>
                  {/* Pulled left by the icon's own padding, to line up with the text below. */}
                  {Icon && <Icon className="shrink-0 -ml-[1.5px]" size={18} strokeWidth={2.25} aria-hidden="true" />}
                  <span>{subject}{index < tutor.subjects.length - 1 && <span className="sr-only">, </span>}</span>
                </span>
              );
            })}
          </b>
        ) : (
          <b className="block text-[17px] font-bold [text-wrap:balance]">{subjectsLine(tutor.subjects)}</b>
        )}
        <span className="block text-[12.5px]">{tutor.university}, {tutor.qualification}</span>
        <p className="m-0 mt-[26px] min-h-[104px] line-clamp-4">
          {/* Two floats keep the end of the fourth line clear for the arrow:
              one three lines tall, then a gap for the arrow. */}
          {href && (
            <>
              <span className="float-right w-0 h-[78px]" aria-hidden="true" />
              <span className="float-right clear-both w-[28px] h-[26px]" aria-hidden="true" />
            </>
          )}
          {tutor.profileSummary}
        </p>
      </div>
      {href && <ArrowRight className="absolute right-[17px] bottom-[16px]" size={22} strokeWidth={2.5} aria-hidden="true" />}
    </>
  );
  const props = {
    className: `note-card relative flex flex-col px-[20px] pt-[20px] pb-[14px] ${className}`,
    style: { "--tint": tutor.tint, "--rest": rest } as React.CSSProperties,
    "data-testid": testId,
  };
  return href ? <Link href={href} onClick={onClick} {...props}>{body}</Link> : <div {...props}>{body}</div>;
}
