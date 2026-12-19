// PROTOTYPE ONLY: made-up data for the Services prototype (#182).
// Nothing here is read from the API; the tutors mirror the local seed data.
//
// The model: a fixed, site-wide list of Ways to learn, each described once;
// and one Service per offer. A Service names a Way to learn, which is only a
// label, and is dated if and only if it has a start: start only is a one-off,
// start and end is a run. Everything else on it is optional.

import { format, parseISO } from "date-fns";

export type Intake = "accepting" | "limited" | "full";

export type ProtoTutor = {
  slug: string;
  name: string;
  subject: string;
  tint: string;
  intake: Intake;
  summary: string;
  // From the seed, for when a local database has hers blank.
  availability?: string;
  // Shows her profile without "How <name> teaches", as if she left it blank.
  noTeachingPoints?: boolean;
};

export const tutors: ProtoTutor[] = [
  {
    slug: "maya-shah",
    availability: "Weekday evenings after 4pm and Saturday mornings",
    name: "Maya Shah",
    subject: "English Literature & essay writing",
    tint: "#D98F7F",
    intake: "accepting",
    summary: "Helps students turn close reading into confident, well-argued essays.",
  },
  {
    slug: "sophie-williams",
    availability: "Tuesday to Thursday, 5pm to 8pm",
    name: "Sophie Williams",
    subject: "Mathematics & Chemistry",
    tint: "#D8B267",
    intake: "limited",
    summary: "Makes the method visible, so a hard question becomes a set of small steps.",
  },
  {
    slug: "amina-patel",
    availability: "Weekends, plus Monday and Wednesday after school",
    name: "Amina Patel",
    subject: "Biology & Psychology",
    tint: "#B5A1CC",
    intake: "accepting",
    summary: "Connects the biology to the exam question, and the exam question to the mark scheme.",
  },
  {
    slug: "clara-montgomery-abernethy",
    noTeachingPoints: true,
    availability: "Weekday afternoons from 3:30pm, and some Sunday mornings",
    name: "Clara Montgomery-Abernethy",
    subject: "History & Politics",
    tint: "#83B7B0",
    intake: "limited",
    summary: "Teaches students to weigh evidence and write an argument that holds.",
  },
  {
    slug: "nora-lewis",
    name: "Nora Lewis",
    subject: "Physics & Mathematics",
    tint: "#C7A6A0",
    intake: "full",
    summary: "Builds physical intuition first, then the maths to match.",
  },
];

export const tutorBySlug = (slug: string) => tutors.find((t) => t.slug === slug);

// ---------------------------------------------------------------------------
// Ways to learn: fixed, and described once for the whole site (the Owner
// writes these). Only a label: any of them can be dated or not.

export type Way = "one-to-one" | "pair" | "group" | "topic-block" | "mock" | "workshop" | "course";

export type WayInfo = {
  label: string;
  plural: string;
  short: string;
  description: string;
};

export const ways: Record<Way, WayInfo> = {
  "one-to-one": {
    label: "One-to-one",
    plural: "One-to-one lessons",
    short: "Lessons for one student, at her pace.",
    description:
      "Lessons for one student, at her pace and on her own exam board and set texts. Usually weekly and ongoing, though some tutors also offer a single lesson on a set date.",
  },
  pair: {
    label: "Pair",
    plural: "Pair lessons",
    short: "Two students at the same level, sharing a lesson and the cost.",
    description:
      "Two students at a similar level, often friends or siblings, sharing one lesson and splitting the cost. It works best when both are working towards the same exam.",
  },
  group: {
    label: "Group",
    plural: "Group lessons",
    short: "Regular lessons for a small group at the same level.",
    description:
      "Regular lessons for a small group of students at a similar level, usually three to six, working through the course together. Usually weekly and ongoing, and cheaper per student than one-to-one.",
  },
  "topic-block": {
    label: "Topic block",
    plural: "Topic blocks",
    short: "A short run of small-group lessons on one topic.",
    description:
      "A short run of small-group lessons, usually two to four, on one topic that students often find hard. Booked as a whole, with a few places each time.",
  },
  mock: {
    label: "Walking-talking mock",
    plural: "Walking-talking mocks",
    short: "A real exam paper, worked through live while students follow along.",
    description:
      "The tutor sits a real past paper live on screen and talks through every decision as she makes it: how she reads the question, plans, and manages the clock. Students watch, try the same question alongside her if they like, and ask questions in the chat. Cameras stay off for students.",
  },
  workshop: {
    label: "Workshop",
    plural: "Workshops",
    short: "One session on a single skill.",
    description:
      "A single session on one skill or question type. Students work through examples together and leave with something they can use in their next piece of work.",
  },
  course: {
    label: "Revision course",
    plural: "Revision courses",
    short: "Several linked sessions before an exam, booked as one.",
    description:
      "Several linked sessions, usually over a holiday, that cover a whole paper or year of content before the exam. Booked as one course, with exam questions done together along the way.",
  },
};

export const wayOrder: Way[] = ["one-to-one", "pair", "group", "topic-block", "mock", "workshop", "course"];
export const waysToLearnHref = (way: Way) => `/prototype/ways-to-learn#${way}`;

// ---------------------------------------------------------------------------
// Services: one record per offer.

export type PriceUnit = "per-lesson" | "total";

export type Service = {
  id: string;
  tutorSlug: string;
  way: Way;
  title?: string;
  note?: string; // the short description, on the card in full; at most SHORT_DESCRIPTION_MAX
  description?: string; // the long description: "What happens on the day" when booking, only if written
  subject?: string;
  level?: string;
  price?: number; // pounds; 0 is Free; missing is "Ask about price"
  priceUnit?: PriceUnit;
  minutes?: number; // one lesson or meeting
  places: Intake;
  maxPlaces?: number; // the most students at once; blank shows nothing
  startsAt?: string; // UK clock time, YYYY-MM-DDTHH:mm
  endsAt?: string; // needs startsAt; not before it
  meetings?: number;
  schedule?: string; // short free text, like "Tuesdays 18:00–19:30"
};

export const services: Service[] = [
  // --- Undated: ongoing, asked about by Enquiry ---------------------------
  { id: "m1", tutorSlug: "maya-shah", way: "one-to-one", minutes: 60, price: 55, priceUnit: "per-lesson", places: "accepting", note: "Close reading, essay planning and timed practice, on your own set texts." },
  // Two one-to-ones of different lengths.
  { id: "w1", tutorSlug: "sophie-williams", way: "one-to-one", minutes: 60, price: 60, priceUnit: "per-lesson", places: "limited", note: "Built around the topics that feel hardest, with past-paper practice." },
  { id: "w2", tutorSlug: "sophie-williams", way: "one-to-one", title: "Quick check-ins before an exam", minutes: 30, price: 32, priceUnit: "per-lesson", places: "accepting", note: "Half an hour on one question you're stuck on, for students I already teach or have taught." },
  { id: "w3", tutorSlug: "sophie-williams", way: "pair", maxPlaces: 2, minutes: 60, price: 35, priceUnit: "per-lesson", places: "accepting" },
  { id: "a1", tutorSlug: "amina-patel", way: "one-to-one", minutes: 60, price: 55, priceUnit: "per-lesson", places: "accepting" },
  // Ongoing group lessons.
  { id: "a5", tutorSlug: "amina-patel", way: "group", maxPlaces: 5, subject: "Biology", level: "GCSE", minutes: 60, price: 25, priceUnit: "per-lesson", places: "limited", note: "A weekly group of up to five, working through the GCSE course one topic at a time." },
  // An undated workshop: any Way to learn can be ongoing.
  { id: "a2", tutorSlug: "amina-patel", way: "workshop", maxPlaces: 20, title: "Research methods for your school group", subject: "Psychology", level: "A-level", minutes: 90, places: "accepting", note: "I run this for a sixth-form class or study group on a date that suits you. Ask about price for your group size.", description: "Designed for groups of 4 to 20, online or in school if you're near Leeds. We cover sampling, experimental design, reliability and validity, and the 12-mark design question, with a short practical the group designs together.\n\nTell me your exam board and when your students sit Paper 2, and I'll fit the examples to it." },
  { id: "c1", tutorSlug: "clara-montgomery-abernethy", way: "one-to-one", minutes: 60, price: 50, priceUnit: "per-lesson", places: "limited", note: "Essay structure, source analysis and the reading that makes an argument stand out." },
  { id: "n1", tutorSlug: "nora-lewis", way: "one-to-one", minutes: 60, price: 60, priceUnit: "per-lesson", places: "full" },

  // --- Dated, upcoming ----------------------------------------------------
  // A run under way: started 9 Dec, ends 13 Jan. Listed, can't be booked.
  { id: "c2", tutorSlug: "clara-montgomery-abernethy", way: "topic-block", maxPlaces: 6, title: "Cold War essays that hold together", subject: "History", level: "A-level", minutes: 60, meetings: 4, schedule: "Wednesdays 17:30–18:30", price: 60, priceUnit: "total", places: "full", startsAt: "2026-12-09T17:30", endsAt: "2027-01-13T18:30", note: "Four evenings on planning and writing the 25-mark Cold War essay: 9 and 16 December, then 6 and 13 January." },
  { id: "w4", tutorSlug: "sophie-williams", way: "topic-block", maxPlaces: 6, title: "Algebra that behaves", subject: "Maths", level: "GCSE", minutes: 75, meetings: 3, schedule: "Tuesdays 17:00–18:15", price: 50, priceUnit: "total", places: "limited", startsAt: "2027-01-12T17:00", endsAt: "2027-01-26T18:15", note: "For students who lose marks on the algebra inside harder questions..", description: "Week 1 is rearranging and substitution, week 2 factorising and quadratics, week 3 simultaneous equations and inequalities. Each evening starts with a five-question warm-up and ends with two real exam questions done together.\n\nYou'll need a calculator and paper; I send a short worksheet the day before each session. Missed one? I'll send the notes and the questions we did." },
  { id: "c3", tutorSlug: "clara-montgomery-abernethy", way: "topic-block", maxPlaces: 8, title: "The source question, step by step", subject: "History", level: "GCSE", minutes: 60, meetings: 2, schedule: "Tuesdays 17:30–18:30", price: 30, priceUnit: "total", places: "full", startsAt: "2027-01-19T17:30", endsAt: "2027-01-26T18:30", note: "Provenance, content and context, with a past source paper marked together at the end." },
  { id: "m2", tutorSlug: "maya-shah", way: "mock", maxPlaces: 30, title: "Macbeth and An Inspector Calls", subject: "English Literature", level: "GCSE", minutes: 105, price: 20, places: "limited", startsAt: "2027-01-23T10:00", note: "Paper 1 Section A and Paper 2 Section A, written live in full. I share my annotated answers afterwards.", description: "We start at 10:00 sharp with the Macbeth extract question, 50 minutes, timed, cameras on but mics off. I write my own answer at the same time on a shared screen, so you can see how a top-band answer is planned and where I change my mind.\n\nAfter a 5-minute break we do the same for An Inspector Calls. In the last 10 minutes I go through the three things most people miss, and you can ask anything.\n\nAfterwards I email everyone my annotated answers and the mark scheme. If you'd like your own answer marked, send it within a week and I'll return it with comments for £10." },
  // A dated one-to-one: a single lesson on a set date.
  { id: "m5", tutorSlug: "maya-shah", way: "one-to-one", title: "Mock results: one lesson to go through yours", level: "GCSE and A-level", minutes: 45, price: 40, places: "limited", startsAt: "2027-01-25T16:00", note: "Bring your marked mock paper and we'll turn the comments into a plan for the next three months." },
  { id: "a3", tutorSlug: "amina-patel", way: "workshop", maxPlaces: 12, title: "Research methods without the panic", subject: "Psychology", level: "A-level", minutes: 60, price: 15, places: "accepting", startsAt: "2027-01-28T18:00", note: "Sampling, validity and the 12-mark design question, taken apart one at a time." },
  { id: "w5", tutorSlug: "sophie-williams", way: "mock", title: "A-level Chemistry Paper 1", subject: "Chemistry", level: "A-level", minutes: 120, price: 25, places: "accepting", startsAt: "2027-02-06T10:00", note: "A past Paper 1 worked through live, with the mark scheme on screen as we go." },
  // A rerun of w4, made with Duplicate.
  { id: "w6", tutorSlug: "sophie-williams", way: "topic-block", maxPlaces: 6, title: "Algebra that behaves", subject: "Maths", level: "GCSE", minutes: 75, meetings: 3, schedule: "Tuesdays 17:00–18:15", price: 50, priceUnit: "total", places: "accepting", startsAt: "2027-02-09T17:00", endsAt: "2027-02-23T18:15", note: "For students who lose marks on the algebra inside harder questions.." },
  // No title: shows as the Way to learn's name. Free.
  { id: "m3", tutorSlug: "maya-shah", way: "workshop", maxPlaces: 10, subject: "English", level: "GCSE and A-level", minutes: 60, price: 0, places: "accepting", startsAt: "2027-02-11T18:00", note: "One hour on the paragraph examiners read first: we build three introductions together." },
  { id: "n2", tutorSlug: "nora-lewis", way: "mock", title: "GCSE Physics Paper 2", subject: "Physics", level: "GCSE", minutes: 105, price: 20, places: "accepting", startsAt: "2027-02-20T10:00", note: "Every calculation written out line by line." },
  { id: "m4", tutorSlug: "maya-shah", way: "mock", title: "Power and Conflict poetry", subject: "English Literature", level: "GCSE", minutes: 90, price: 20, places: "accepting", startsAt: "2027-03-06T10:00", note: "The comparison question written live from the anthology, then an unseen poem from scratch." },
  // No price set: "Ask about price".
  { id: "a4", tutorSlug: "amina-patel", way: "course", maxPlaces: 8, title: "Easter revision: A-level Biology in four evenings", subject: "Biology", level: "A-level", minutes: 90, meetings: 4, schedule: "Mon 29 Mar to Thu 1 Apr, 18:00–19:30", places: "accepting", startsAt: "2027-03-29T18:00", endsAt: "2027-04-01T19:30", note: "The whole of Year 13 in four linked evenings, each ending with exam questions done together." },
  { id: "m6", tutorSlug: "maya-shah", way: "workshop", title: "Unseen poetry: a way in", subject: "English Literature", level: "GCSE", minutes: 75, price: 15, places: "accepting", startsAt: "2027-04-10T10:00", note: "A method for the unseen poem that works on any poem: first read, second read, then a plan in five minutes." },

  // --- Dated, ended: the 6 most recent show under Past --------------------
  { id: "p1", tutorSlug: "maya-shah", way: "mock", title: "Macbeth and An Inspector Calls", subject: "English Literature", level: "GCSE", minutes: 105, price: 20, places: "full", startsAt: "2026-12-05T10:00", note: "Paper 1 Section A and Paper 2 Section A, written live in full." },
  { id: "p2", tutorSlug: "sophie-williams", way: "topic-block", maxPlaces: 6, title: "Algebra that behaves", subject: "Maths", level: "GCSE", minutes: 75, meetings: 3, schedule: "Tuesdays 17:00–18:15", price: 50, priceUnit: "total", places: "full", startsAt: "2026-11-17T17:00", endsAt: "2026-12-01T18:15", note: "Rearranging, factorising and solving." },
  { id: "p3", tutorSlug: "clara-montgomery-abernethy", way: "topic-block", maxPlaces: 8, title: "The source question, step by step", subject: "History", level: "GCSE", minutes: 60, meetings: 2, schedule: "Tuesdays 17:30–18:30", price: 30, priceUnit: "total", places: "limited", startsAt: "2026-11-17T17:30", endsAt: "2026-11-24T18:30", note: "Provenance, content and context." },
  { id: "p4", tutorSlug: "amina-patel", way: "workshop", maxPlaces: 12, title: "Research methods without the panic", subject: "Psychology", level: "A-level", minutes: 60, price: 15, places: "full", startsAt: "2026-11-12T18:00", note: "The research-methods questions students dread." },
  { id: "p5", tutorSlug: "nora-lewis", way: "mock", title: "GCSE Physics Paper 1", subject: "Physics", level: "GCSE", minutes: 105, price: 20, places: "accepting", startsAt: "2026-10-31T10:00", note: "A full Paper 1 worked live." },
  { id: "p6", tutorSlug: "maya-shah", way: "workshop", subject: "English", level: "GCSE and A-level", minutes: 60, price: 0, places: "full", startsAt: "2026-10-15T18:00", note: "One hour on the paragraph examiners read first." },
  // Seventh: older than the 6 shown, so it doesn't appear.
  { id: "p7", tutorSlug: "sophie-williams", way: "mock", title: "GCSE Maths Paper 1", subject: "Maths", level: "GCSE", minutes: 90, price: 15, places: "accepting", startsAt: "2026-10-03T10:00", note: "A full Paper 1 worked live." },
];

// Short enough that the card shows it whole, at most about four lines.
export const SHORT_DESCRIPTION_MAX = 140;

export type ServiceView = Service & { tutor: ProtoTutor };

export const viewService = (s: Service): ServiceView => ({ ...s, tutor: tutorBySlug(s.tutorSlug)! });
export const serviceById = (id: string) => services.find((s) => s.id === id);

// ---------------------------------------------------------------------------
// Dates. Booking closes at the start; a Service ends at its end, or at its
// start if it has none, so a one-off leaves What's on as it begins.

const at = (iso: string) => new Date(iso).getTime();
export const isDated = (s: Service) => Boolean(s.startsAt);
export const endTime = (s: Service) => at(s.endsAt ?? s.startsAt!);
export const hasStarted = (s: Service) => isDated(s) && at(s.startsAt!) <= Date.now();
export const hasEnded = (s: Service) => isDated(s) && endTime(s) <= Date.now();
// Started, not ended: only a run can be under way.
export const isUnderWay = (s: Service) => hasStarted(s) && !hasEnded(s);
// Undated, or dated and not yet ended.
export const isCurrent = (s: Service) => !hasEnded(s);

// What's on: dated, not ended, soonest first.
export const upcomingServices = (list: Service[] = services) =>
  list.filter((s) => isDated(s) && !hasEnded(s)).map(viewService).sort((a, b) => a.startsAt!.localeCompare(b.startsAt!));

// The 6 most recently ended.
export const pastServices = (list: Service[] = services) =>
  list.filter(hasEnded).map(viewService).sort((a, b) => endTime(b) - endTime(a)).slice(0, 6);

// A Tutor's current Services, grouped by Way to learn in the code's order,
// undated first, then dated by start.
export const currentServicesFor = (slug: string, list: Service[] = services) =>
  list
    .filter((s) => s.tutorSlug === slug && isCurrent(s))
    .sort(
      (a, b) =>
        wayOrder.indexOf(a.way) - wayOrder.indexOf(b.way) ||
        Number(isDated(a)) - Number(isDated(b)) ||
        (a.startsAt ?? "").localeCompare(b.startsAt ?? ""),
    );

// ---------------------------------------------------------------------------
// Wording.

export const placesLabels: Record<Intake, string> = {
  accepting: "Places available",
  limited: "Few places left",
  full: "Full",
};

export const titleOf = (s: Service) => s.title || ways[s.way].plural;

export function formatPrice(s: Pick<Service, "price" | "priceUnit">) {
  if (s.price === undefined) return "Ask about price";
  if (s.price === 0) return "Free";
  const unit = s.priceUnit === "per-lesson" ? " per lesson" : s.priceUnit === "total" ? " in total" : "";
  return `£${s.price}${unit}`;
}

// "Up to 6 students", "1 student", or "" when not set.
export function formatMaxPlaces(s: Pick<Service, "maxPlaces">) {
  if (!s.maxPlaces) return "";
  return s.maxPlaces === 1 ? "1 student" : `Up to ${s.maxPlaces} students`;
}

export function formatLength(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

// "4 × 90 min, Tuesdays 18:00–19:30", "60 min", or "" when none is set.
export function formatShape(s: Service) {
  const length = s.minutes ? formatLength(s.minutes) : "";
  const count = isDated(s) && s.meetings && s.meetings > 1 ? `${s.meetings} × ${length || "lessons"}` : length;
  return [count, isDated(s) ? s.schedule : ""].filter(Boolean).join(", ");
}

export const enquireHref = (s: Service) => `/enquire?tutor=${s.tutorSlug}&service=${s.id}`;

export const firstName = (name: string) => name.split(" ")[0];

// The Enquiry message pre-filled from ?service=: the title and dates.
export function enquiryMessage(s: Service, name: string) {
  const what = s.title ? `"${s.title}" (${ways[s.way].label.toLowerCase()})` : ways[s.way].plural.toLowerCase();
  if (!isDated(s)) return `Hi ${name},\nI'd like to find out more about ${s.title ? what : `${what} with you`}.`;
  const start = parseISO(s.startsAt!);
  const when = s.endsAt ? `starting ${format(start, "EEEE d MMMM")}` : `on ${format(start, "EEEE d MMMM")} at ${format(start, "HH:mm")}`;
  return `Hi ${name},\nI'd like to book a place on ${what} ${when}.`;
}
