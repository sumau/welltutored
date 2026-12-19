// The only list of ways to learn. The `way_to_learn` enum, the public API and
// every page read from here; the docs describe the rules without naming them.
// The Owner writes the descriptions: generic, about the approach, never a topic.

export const WAYS_TO_LEARN = [
  "one-to-one",
  "pair",
  "topic-block",
  "walking-talking-mock",
  "workshop",
  "revision-course",
] as const;

export type WayToLearn = (typeof WAYS_TO_LEARN)[number];

/** Arranged with the Tutor by Enquiry, or run as dated Classes. */
export type Booking = "enquiry" | "dated";

export type WayToLearnInfo = {
  label: string;
  plural: string;
  booking: Booking;
  /** The section's id on the Ways to learn page, as in `/ways-to-learn#pair-lessons`. */
  anchor: string;
  description: string;
};

export const waysToLearn: Record<WayToLearn, WayToLearnInfo> = {
  "one-to-one": {
    label: "One-to-one",
    plural: "One-to-one lessons",
    booking: "enquiry",
    anchor: "one-to-one-lessons",
    description:
      "Regular lessons for one student, usually weekly, at the student's pace and on her own exam board and set texts. You arrange them with the tutor by enquiry, and she suggests a time that suits you both.",
  },
  pair: {
    label: "Pair",
    plural: "Pair lessons",
    booking: "enquiry",
    anchor: "pair-lessons",
    description:
      "Two students at a similar level, often friends or siblings, sharing one lesson and splitting the cost. It works best when both are working towards the same exam. Arranged by enquiry, like one-to-one lessons.",
  },
  "topic-block": {
    label: "Topic block",
    plural: "Topic blocks",
    booking: "dated",
    anchor: "topic-blocks",
    description:
      "A short run of small-group lessons, usually two to four, on one topic that students often find hard. Each block has set dates and a few places, and is booked as a whole.",
  },
  "walking-talking-mock": {
    label: "Walking-talking mock",
    plural: "Walking-talking mocks",
    booking: "dated",
    anchor: "walking-talking-mocks",
    description:
      "The tutor sits a real past paper live on screen and talks through every decision as she makes it: how she reads the question, plans, and manages the clock. Students watch, try the same question alongside her if they like, and ask questions in the chat. Cameras stay off for students.",
  },
  workshop: {
    label: "Workshop",
    plural: "Workshops",
    booking: "dated",
    anchor: "workshops",
    description:
      "A single session on one skill or question type, on a set date. Students work through examples together and leave with something they can use in their next piece of work.",
  },
  "revision-course": {
    label: "Revision course",
    plural: "Revision courses",
    booking: "dated",
    anchor: "revision-courses",
    description:
      "Several linked sessions, usually over a holiday, that cover a whole paper or year of content before the exam. Booked as one course, with exam questions done together along the way.",
  },
};

export function isDatedWay(way: WayToLearn): boolean {
  return waysToLearn[way].booking === "dated";
}
