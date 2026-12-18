// PROTOTYPE ONLY: made-up data for the Services and Classes prototype (#176).
// Nothing here is read from the API; the tutors mirror the local seed data.
//
// The model: six fixed kinds, each described once for the whole site; a
// Service is a Tutor ticking a kind (at most one per kind), with an optional
// note in her own words; a Class is one specific, dated run of a dated kind,
// carrying all its own details.

export type Intake = "accepting" | "limited" | "full";

export type ProtoTutor = {
  slug: string;
  name: string;
  subject: string;
  tint: string;
  intake: Intake;
  summary: string;
};

export const tutors: ProtoTutor[] = [
  {
    slug: "maya-shah",
    name: "Maya Shah",
    subject: "English Literature & essay writing",
    tint: "#D98F7F",
    intake: "accepting",
    summary: "Helps students turn close reading into confident, well-argued essays.",
  },
  {
    slug: "sophie-williams",
    name: "Sophie Williams",
    subject: "Mathematics & Chemistry",
    tint: "#D8B267",
    intake: "limited",
    summary: "Makes the method visible, so a hard question becomes a set of small steps.",
  },
  {
    slug: "amina-patel",
    name: "Amina Patel",
    subject: "Biology & Psychology",
    tint: "#B5A1CC",
    intake: "accepting",
    summary: "Connects the biology to the exam question, and the exam question to the mark scheme.",
  },
  {
    slug: "clara-montgomery-abernethy",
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
// Kinds: fixed, and described once for the whole site (the Owner writes these).
// Each description is about the approach, never a particular topic.

export type Kind = "one-to-one" | "pair" | "topic-block" | "mock" | "workshop" | "course";

export type KindInfo = {
  label: string;
  plural: string;
  booked: "enquiry" | "dated";
  // One line, for a profile note with nothing of her own written.
  short: string;
  // The full site-wide description, for Ways to learn and the Class page.
  description: string;
};

export const kinds: Record<Kind, KindInfo> = {
  "one-to-one": {
    label: "One-to-one",
    plural: "One-to-one lessons",
    booked: "enquiry",
    short: "Regular lessons for one student, arranged by enquiry.",
    description:
      "Regular lessons for one student, usually weekly, at the student's pace and on her own exam board and set texts. You arrange them with the tutor by enquiry, and she suggests a time that suits you both.",
  },
  pair: {
    label: "Pair",
    plural: "Pair lessons",
    booked: "enquiry",
    short: "Two students at the same level, sharing a lesson and the cost.",
    description:
      "Two students at a similar level, often friends or siblings, sharing one lesson and splitting the cost. It works best when both are working towards the same exam. Arranged by enquiry, like one-to-one lessons.",
  },
  "topic-block": {
    label: "Topic block",
    plural: "Topic blocks",
    booked: "dated",
    short: "A short run of small-group lessons on one topic.",
    description:
      "A short run of small-group lessons, usually two to four, on one topic that students often find hard. Each block has set dates and a few places, and is booked as a whole.",
  },
  mock: {
    label: "Walking-talking mock",
    plural: "Walking-talking mocks",
    booked: "dated",
    short: "A real exam paper, worked through live while students follow along.",
    description:
      "The tutor sits a real past paper live on screen and talks through every decision as she makes it: how she reads the question, plans, and manages the clock. Students watch, try the same question alongside her if they like, and ask questions in the chat. Cameras stay off for students.",
  },
  workshop: {
    label: "Workshop",
    plural: "Workshops",
    booked: "dated",
    short: "One session on a single skill, on a set date.",
    description:
      "A single session on one skill or question type, on a set date. Students work through examples together and leave with something they can use in their next piece of work.",
  },
  course: {
    label: "Revision course",
    plural: "Revision courses",
    booked: "dated",
    short: "Several linked sessions before an exam, booked as one.",
    description:
      "Several linked sessions, usually over a holiday, that cover a whole paper or year of content before the exam. Booked as one course, with exam questions done together along the way.",
  },
};

export const kindOrder: Kind[] = ["one-to-one", "pair", "topic-block", "mock", "workshop", "course"];
export const isDatedKind = (kind: Kind) => kinds[kind].booked === "dated";
export const waysToLearnHref = (kind: Kind) => `/prototype/ways-to-learn#${kind}`;

// ---------------------------------------------------------------------------
// Services: a Tutor ticking a kind. One-to-one and pair carry her length and
// price; dated kinds carry only the optional note.

export type Service = {
  tutorSlug: string;
  kind: Kind;
  note?: string;
  minutes?: number;
  price?: number | null; // null: free
};

export const services: Service[] = [
  { tutorSlug: "maya-shah", kind: "one-to-one", minutes: 60, price: 55, note: "Close reading, essay planning and timed practice, on your own set texts." },
  { tutorSlug: "maya-shah", kind: "mock", note: "I share my annotated answers with everyone afterwards." },
  { tutorSlug: "maya-shah", kind: "workshop" },
  { tutorSlug: "sophie-williams", kind: "one-to-one", minutes: 60, price: 60, note: "Built around the topics that feel hardest, with past-paper practice." },
  { tutorSlug: "sophie-williams", kind: "pair", minutes: 60, price: 35 },
  { tutorSlug: "sophie-williams", kind: "topic-block", note: "Never more than six students, so everyone gets a turn at the board." },
  { tutorSlug: "sophie-williams", kind: "mock", note: "The mark scheme stays on screen as we go." },
  { tutorSlug: "amina-patel", kind: "one-to-one", minutes: 60, price: 55 },
  { tutorSlug: "amina-patel", kind: "workshop", note: "Mostly Psychology research methods, the part students dread." },
  { tutorSlug: "amina-patel", kind: "course" },
  { tutorSlug: "clara-montgomery-abernethy", kind: "one-to-one", minutes: 60, price: 50, note: "Essay structure, source analysis and the reading that makes an argument stand out." },
  { tutorSlug: "clara-montgomery-abernethy", kind: "topic-block" },
  { tutorSlug: "nora-lewis", kind: "one-to-one", minutes: 60, price: 60 },
  { tutorSlug: "nora-lewis", kind: "mock", note: "Every calculation written out line by line." },
];

export const servicesFor = (slug: string) =>
  services.filter((s) => s.tutorSlug === slug).sort((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind));

// ---------------------------------------------------------------------------
// Classes: one specific, dated run of a dated kind, with its own details.

export type ProtoClass = {
  id: string;
  tutorSlug: string;
  kind: Kind;
  title: string;
  description: string;
  subject: string;
  level: string; // free text, in her own words
  minutes: number;
  meetings: number; // 1 for a one-off
  price: number | null; // null: free; for several meetings, the whole run
  startsAt: string; // ISO, UK time; "" while a new Class has no date
  endsAt?: string; // ISO date of the last meeting, optional
  places: Intake;
};

export const classes: ProtoClass[] = [
  // Running now: started 9 Dec, ends 13 Jan. Shows as upcoming, can't be booked.
  { id: "c1", tutorSlug: "clara-montgomery-abernethy", kind: "topic-block", title: "Cold War essays that hold together", description: "Four evenings on planning and writing the 25-mark Cold War essay: 9 and 16 December, then 6 and 13 January.", subject: "History", level: "A-level", minutes: 60, meetings: 4, price: 60, startsAt: "2026-12-09T17:30:00", endsAt: "2027-01-13", places: "full" },
  { id: "s1", tutorSlug: "sophie-williams", kind: "topic-block", title: "Algebra that behaves", description: "Three Tuesdays on rearranging, factorising and solving, for students who lose marks on the algebra inside harder questions. 12, 19 and 26 January.", subject: "Maths", level: "GCSE", minutes: 75, meetings: 3, price: 50, startsAt: "2027-01-12T17:00:00", endsAt: "2027-01-26", places: "limited" },
  { id: "s3", tutorSlug: "clara-montgomery-abernethy", kind: "topic-block", title: "The source question, step by step", description: "Two Tuesdays on provenance, content and context, with a past source paper marked together at the end. 19 and 26 January.", subject: "History", level: "GCSE", minutes: 60, meetings: 2, price: 30, startsAt: "2027-01-19T17:30:00", endsAt: "2027-01-26", places: "full" },
  { id: "s4", tutorSlug: "maya-shah", kind: "mock", title: "Macbeth and An Inspector Calls", description: "Paper 1 Section A and Paper 2 Section A, written live in full. I say out loud how I read each question, plan, and choose quotations.", subject: "English Literature", level: "GCSE", minutes: 105, meetings: 1, price: 20, startsAt: "2027-01-23T10:00:00", places: "limited" },
  { id: "s5", tutorSlug: "amina-patel", kind: "workshop", title: "Research methods without the panic", description: "The research-methods questions students dread, taken apart one at a time: sampling, validity and the 12-mark design question.", subject: "Psychology", level: "A-level", minutes: 60, meetings: 1, price: 15, startsAt: "2027-01-28T18:00:00", places: "accepting" },
  { id: "s6", tutorSlug: "sophie-williams", kind: "mock", title: "A-level Chemistry Paper 1", description: "A past Paper 1 worked through live, question by question, with the mark scheme on screen as we go.", subject: "Chemistry", level: "A-level", minutes: 120, meetings: 1, price: 25, startsAt: "2027-02-06T10:00:00", places: "accepting" },
  // A rerun of s1, made with Duplicate.
  { id: "s7", tutorSlug: "sophie-williams", kind: "topic-block", title: "Algebra that behaves", description: "Three Tuesdays on rearranging, factorising and solving, for students who lose marks on the algebra inside harder questions. 9, 16 and 23 February.", subject: "Maths", level: "GCSE", minutes: 75, meetings: 3, price: 50, startsAt: "2027-02-09T17:00:00", endsAt: "2027-02-23", places: "accepting" },
  // Two workshops on different topics: one Workshop Service, two Classes.
  { id: "s2", tutorSlug: "maya-shah", kind: "workshop", title: "Writing a strong introduction", description: "One hour on the paragraph examiners read first. We take three essay questions and build an introduction for each together.", subject: "English", level: "GCSE and A-level", minutes: 60, meetings: 1, price: null, startsAt: "2027-02-11T18:00:00", places: "accepting" },
  { id: "s8", tutorSlug: "nora-lewis", kind: "mock", title: "GCSE Physics Paper 2", description: "A full Paper 2 worked live, with the calculations written out line by line.", subject: "Physics", level: "GCSE", minutes: 105, meetings: 1, price: 20, startsAt: "2027-02-20T10:00:00", places: "accepting" },
  { id: "s10", tutorSlug: "maya-shah", kind: "mock", title: "Power and Conflict poetry", description: "The comparison question written live from the anthology, then an unseen poem from scratch.", subject: "English Literature", level: "GCSE", minutes: 90, meetings: 1, price: 20, startsAt: "2027-03-06T10:00:00", places: "accepting" },
  { id: "s11", tutorSlug: "amina-patel", kind: "course", title: "Easter revision: A-level Biology in four evenings", description: "The whole of Year 13 in four linked evenings, Monday 29 March to Thursday 1 April, each ending with exam questions done together.", subject: "Biology", level: "A-level", minutes: 90, meetings: 4, price: 80, startsAt: "2027-03-29T18:00:00", endsAt: "2027-04-01", places: "accepting" },
  { id: "s12", tutorSlug: "maya-shah", kind: "workshop", title: "Unseen poetry: a way in", description: "A method for the unseen poem that works on any poem: first read, second read, then a plan in five minutes.", subject: "English Literature", level: "GCSE", minutes: 75, meetings: 1, price: 15, startsAt: "2027-04-10T10:00:00", places: "accepting" },
  // Ended: the 6 most recent show under "Past classes".
  { id: "p1", tutorSlug: "maya-shah", kind: "mock", title: "Macbeth and An Inspector Calls", description: "Paper 1 Section A and Paper 2 Section A, written live in full.", subject: "English Literature", level: "GCSE", minutes: 105, meetings: 1, price: 20, startsAt: "2026-12-05T10:00:00", places: "full" },
  { id: "p2", tutorSlug: "sophie-williams", kind: "topic-block", title: "Algebra that behaves", description: "Three Tuesdays on rearranging, factorising and solving.", subject: "Maths", level: "GCSE", minutes: 75, meetings: 3, price: 50, startsAt: "2026-11-17T17:00:00", endsAt: "2026-12-01", places: "full" },
  { id: "p3", tutorSlug: "clara-montgomery-abernethy", kind: "topic-block", title: "The source question, step by step", description: "Two Tuesdays on provenance, content and context.", subject: "History", level: "GCSE", minutes: 60, meetings: 2, price: 30, startsAt: "2026-11-17T17:30:00", endsAt: "2026-11-24", places: "limited" },
  { id: "p4", tutorSlug: "amina-patel", kind: "workshop", title: "Research methods without the panic", description: "The research-methods questions students dread, taken apart one at a time.", subject: "Psychology", level: "A-level", minutes: 60, meetings: 1, price: 15, startsAt: "2026-11-12T18:00:00", places: "full" },
  { id: "p5", tutorSlug: "nora-lewis", kind: "mock", title: "GCSE Physics Paper 1", description: "A full Paper 1 worked live.", subject: "Physics", level: "GCSE", minutes: 105, meetings: 1, price: 20, startsAt: "2026-10-31T10:00:00", places: "accepting" },
  { id: "p6", tutorSlug: "maya-shah", kind: "workshop", title: "Writing a strong introduction", description: "One hour on the paragraph examiners read first.", subject: "English", level: "GCSE and A-level", minutes: 60, meetings: 1, price: null, startsAt: "2026-10-15T18:00:00", places: "full" },
  // Seventh past Class: older than the 6 shown, so it doesn't appear.
  { id: "p7", tutorSlug: "sophie-williams", kind: "mock", title: "GCSE Maths Paper 1", description: "A full Paper 1 worked live.", subject: "Maths", level: "GCSE", minutes: 90, meetings: 1, price: 15, startsAt: "2026-10-03T10:00:00", places: "accepting" },
];

export type ClassView = ProtoClass & { tutor: ProtoTutor };

export const viewClass = (c: ProtoClass): ClassView => ({ ...c, tutor: tutorBySlug(c.tutorSlug)! });
export const classById = (id: string) => classes.find((c) => c.id === id);

// A Class ends at the end of its last day if it has an end date, otherwise
// when its one meeting finishes.
export function endTime(c: ProtoClass) {
  if (c.endsAt) return new Date(`${c.endsAt}T23:59:59`).getTime();
  return new Date(c.startsAt).getTime() + c.minutes * 60_000;
}
export const hasStarted = (c: ProtoClass) => new Date(c.startsAt).getTime() <= Date.now();
export const hasEnded = (c: ProtoClass) => endTime(c) <= Date.now();

// Soonest first; includes ones under way.
export const upcomingClasses = (list: ProtoClass[] = classes) =>
  list.filter((c) => c.startsAt && !hasEnded(c)).map(viewClass).sort((a, b) => a.startsAt.localeCompare(b.startsAt));

// The 6 most recently ended.
export const pastClasses = () =>
  classes.filter(hasEnded).map(viewClass).sort((a, b) => endTime(b) - endTime(a)).slice(0, 6);

export const placesLabels: Record<Intake, string> = {
  accepting: "Places available",
  limited: "Few places left",
  full: "Full",
};

export function formatPrice(price: number | null) {
  return price === null ? "Free" : `£${price}`;
}

export function formatLength(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

export const firstName = (name: string) => name.split(" ")[0];
