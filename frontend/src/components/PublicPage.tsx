import * as React from "react";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";

// The pieces every public page shares, so their openings, endings and
// buttons stay alike. The heading and divider classes are in index.css.

/** The site's one main button: an indigo pill. */
export const pillButton =
  "rounded-full bg-primary text-primary-foreground text-[17px] font-semibold px-6 py-3.5 hover:bg-primary-border transition-colors inline-flex w-fit";

/** The way back to the tutors, above a page's title. */
export function BackLink({
  onClick,
  testId = "link-back",
  className = "",
}: {
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  testId?: string;
  className?: string;
}) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full text-[14px] font-medium text-muted-foreground hover:text-foreground transition-colors ${className}`}
      data-testid={testId}
    >
      <ArrowLeft size={15} /> All tutors
    </Link>
  );
}

/**
 * The end of a public page: a section heading and a line on the left, one
 * way on level with the heading on the right. On a phone the way on follows
 * the line, so the line isn't stranded below it. `centred` stacks all three
 * down the middle at every width, as Home does.
 */
export function ClosingBand({
  title,
  text,
  action,
  centred = false,
  id,
  testId,
}: {
  title: React.ReactNode;
  text: React.ReactNode;
  action: React.ReactNode;
  centred?: boolean;
  id?: string;
  testId?: string;
}) {
  const titleId = React.useId();
  if (centred) {
    return (
      <section
        className="section-rule px-6 md:px-[30px] py-[72px] md:py-[120px]"
        id={id}
        aria-labelledby={titleId}
      >
        <div
          className="max-w-[1150px] mx-auto flex flex-col items-center text-center gap-[20px]"
          data-testid={testId}
        >
          <h2 id={titleId} className="heading-section m-0">
            {title}
          </h2>
          <p className="m-0 max-w-[36em] text-muted-foreground text-[17px] leading-[1.6] [text-wrap:balance]">
            {text}
          </p>
          <div className="mt-[12px]">{action}</div>
        </div>
      </section>
    );
  }
  return (
    <section
      className="section-rule px-6 md:px-[30px] py-[56px] md:py-[80px]"
      id={id}
      aria-labelledby={titleId}
    >
      <div
        className="max-w-[1150px] mx-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-end gap-x-[24px] gap-y-[18px]"
        data-testid={testId}
      >
        <h2 id={titleId} className="heading-section m-0">
          {title}
        </h2>
        <p className="m-0 md:row-start-2 max-w-[40em] text-muted-foreground text-[17px] leading-[1.6] [text-wrap:pretty]">
          {text}
        </p>
        <div className="mt-[6px] md:mt-0 md:col-start-2 md:row-start-1">{action}</div>
      </div>
    </section>
  );
}
