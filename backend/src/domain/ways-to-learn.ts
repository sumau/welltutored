// The only list of ways to learn. The `way_to_learn` enum, `GET /ways-to-learn`
// and every page read from here; the docs describe the rules without naming
// them. A way to learn is only a label: whether a Service is dated depends on
// its start, not on its way. The wording is the Owner's: generic, about the
// approach, never a topic.

export const WAYS_TO_LEARN = [
  "one-to-one",
  "pair",
  "group",
  "topic-block",
  "walking-talking-mock",
  "workshop",
  "revision-course",
] as const;

export type WayToLearn = (typeof WAYS_TO_LEARN)[number];

export type WayToLearnInfo = {
  label: string;
  plural: string;
  /** One line, for lists and the Workspace editor. */
  short: string;
  description: string;
};

export const waysToLearn: Record<WayToLearn, WayToLearnInfo> = {
  "one-to-one": {
    label: "One-to-one",
    plural: "One-to-one lessons",
    short: "Lessons for one student, at her pace.",
    description:
      "Lessons for one student, at her pace and on her own course, exam board or goal. Usually weekly and ongoing, though some tutors may also offer a single lesson on a set date.",
  },
  pair: {
    label: "Pair",
    plural: "Pair lessons",
    short: "Two students at a similar level, sharing a lesson and the cost.",
    description:
      "Two students at a similar level, often friends or siblings, sharing one lesson and splitting the cost. It works best when both are working towards the same exam.",
  },
  group: {
    label: "Group",
    plural: "Group lessons",
    short: "Regular lessons for a small group at a similar level.",
    description:
      "Regular lessons for a small group of students at a similar level, usually three to six, working through the course together. Usually weekly and ongoing, and often cheaper per student than one-to-one.",
  },
  "topic-block": {
    label: "Topic block",
    plural: "Topic blocks",
    short: "A short run of small-group lessons on one topic.",
    description:
      "A short run of small-group lessons, usually two to four, on one topic that students often find hard. Booked as a whole, usually with only a few places each time.",
  },
  "walking-talking-mock": {
    label: "Walking-talking mock",
    plural: "Walking-talking mocks",
    short: "A real exam paper, worked through live while students follow along.",
    description:
      "The tutor sits a real past paper live on screen and talks through every decision as she makes it: how she reads the question, plans, and manages the clock. Students watch, try the same question alongside her if they like, and ask questions as she goes.",
  },
  workshop: {
    label: "Workshop",
    plural: "Workshops",
    short: "One session on a single skill.",
    description:
      "A single session on one skill or question type. Students work through examples together and leave with something they can use in their next piece of work.",
  },
  "revision-course": {
    label: "Revision course",
    plural: "Revision courses",
    short: "Several linked sessions before an exam, booked as one.",
    description:
      "Several linked sessions, usually over a holiday, that often cover a whole paper or a year of content before the exam. Booked as one course, with exam questions done together along the way.",
  },
};

/** The site's order of ways to learn, for sorting. */
export function wayOrder(way: WayToLearn): number {
  return WAYS_TO_LEARN.indexOf(way);
}
