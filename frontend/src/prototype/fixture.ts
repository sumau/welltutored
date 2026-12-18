// PROTOTYPE ONLY: made-up data for the Session Types prototype. Nothing here
// is read from the API; the tutors mirror the local seed data.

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

// The fixed kinds of session a Tutor can offer. Each is either arranged
// through an Enquiry or run as dated Sessions that a visitor books.
export type Kind = "one-to-one" | "pair" | "group" | "mock" | "workshop" | "course" | "own";

export const kinds: Record<Kind, { label: string; plural: string; booked: "enquiry" | "dated"; hint: string }> = {
  "one-to-one": { label: "One-to-one", plural: "One-to-one", booked: "enquiry", hint: "Regular lessons for one student, arranged by enquiry." },
  pair: { label: "Pair", plural: "Pairs", booked: "enquiry", hint: "Two friends or siblings learning together, arranged by enquiry." },
  group: { label: "Group class", plural: "Group classes", booked: "dated", hint: "A small class on a set date, with a set number of places." },
  mock: { label: "Walking-talking mock", plural: "Walking-talking mocks", booked: "dated", hint: "You work through a real exam paper live while students follow along." },
  workshop: { label: "Workshop", plural: "Workshops", booked: "dated", hint: "A one-off session on a single skill or topic." },
  course: { label: "Revision course", plural: "Revision courses", booked: "dated", hint: "A run of linked sessions, booked as one." },
  own: { label: "Something else", plural: "Other", booked: "enquiry", hint: "Name your own kind of session, and say whether it's arranged by enquiry or has dates." },
};

// A Tutor's own kind: she names it and says how it is booked.
export type OwnKind = { label: string; booked: "enquiry" | "dated" };

export type Level = "GCSE" | "A-level" | "GCSE & A-level";

// A Session Type as one Tutor offers it, in her own words.
export type Offering = {
  id: string;
  tutorSlug: string;
  kind: Kind;
  title: string;
  description: string;
  subject: string;
  level: Level;
  minutes: number;
  price: number | null; // null: free
  places?: number;
  // A revision course runs over several meetings.
  meetings?: number;
  ownKind?: OwnKind;
};

export const kindLabel = (o: Offering) => (o.kind === "own" ? o.ownKind?.label || "Something else" : kinds[o.kind].label);
export const kindPlural = (o: Offering) => (o.kind === "own" ? kindLabel(o) : kinds[o.kind].plural);
export const isDated = (o: Offering) => (o.kind === "own" ? o.ownKind?.booked === "dated" : kinds[o.kind].booked === "dated");
// The filter key: a fixed kind, or one of the Tutors' own kinds by its name.
export const kindKey = (o: Offering) => (o.kind === "own" ? `own:${kindLabel(o)}` : o.kind);

export const offerings: Offering[] = [
  // Maya
  { id: "maya-1to1", tutorSlug: "maya-shah", kind: "one-to-one", title: "Weekly English lessons", description: "Close reading, essay planning and timed practice, at the student's pace and on her set texts.", subject: "English", level: "GCSE & A-level", minutes: 60, price: 55 },
  { id: "maya-mock", tutorSlug: "maya-shah", kind: "mock", title: "Macbeth and An Inspector Calls", description: "I write a full answer to each question live, saying out loud what I'm thinking: how I read the question, plan, choose quotations and manage the clock. Students follow along and ask questions in the chat.", subject: "English", level: "GCSE", minutes: 105, price: 20, places: 30 },
  { id: "maya-workshop", tutorSlug: "maya-shah", kind: "workshop", title: "Writing a strong introduction", description: "One hour on the paragraph examiners read first. We take three essay questions and build an introduction for each together.", subject: "English", level: "GCSE & A-level", minutes: 60, price: null, places: 20 },
  // Sophie
  { id: "sophie-1to1", tutorSlug: "sophie-williams", kind: "one-to-one", title: "Maths or Chemistry lessons", description: "Weekly lessons built around the topics that feel hardest, with worked examples and past-paper practice.", subject: "Maths", level: "GCSE & A-level", minutes: 60, price: 60 },
  { id: "sophie-pair", tutorSlug: "sophie-williams", kind: "pair", title: "Lessons for two", description: "Two students at the same level, sharing a lesson and the cost.", subject: "Maths", level: "GCSE", minutes: 60, price: 35 },
  { id: "sophie-group", tutorSlug: "sophie-williams", kind: "group", title: "Algebra that behaves", description: "A small class on rearranging, factorising and solving, for students who lose marks on the algebra inside harder questions.", subject: "Maths", level: "GCSE", minutes: 75, price: 18, places: 6 },
  { id: "sophie-mock", tutorSlug: "sophie-williams", kind: "mock", title: "A-level Chemistry Paper 1", description: "A past Paper 1 worked through live, question by question, with the mark scheme on screen as we go.", subject: "Chemistry", level: "A-level", minutes: 120, price: 25, places: 25 },
  // Amina
  { id: "amina-1to1", tutorSlug: "amina-patel", kind: "one-to-one", title: "Biology and Psychology lessons", description: "Content, exam technique and the long-answer questions, in whatever balance the student needs.", subject: "Biology", level: "GCSE & A-level", minutes: 60, price: 55 },
  { id: "amina-course", tutorSlug: "amina-patel", kind: "course", title: "Easter revision: A-level Biology in four evenings", description: "Four linked sessions covering the whole of Year 13, each ending with exam questions done together. Booked as one course.", subject: "Biology", level: "A-level", minutes: 90, price: 80, places: 10, meetings: 4 },
  { id: "amina-statement", tutorSlug: "amina-patel", kind: "own", ownKind: { label: "Personal statement read-through", booked: "enquiry" }, title: "Medicine and Psychology personal statements", description: "I read the draft before we meet, then we spend an hour on what to keep, cut and say more plainly.", subject: "Biology", level: "A-level", minutes: 60, price: 45 },
  { id: "amina-workshop", tutorSlug: "amina-patel", kind: "workshop", title: "Research methods without the panic", description: "The Psychology research-methods questions students dread, taken apart one at a time.", subject: "Psychology", level: "A-level", minutes: 60, price: 15, places: 12 },
  // Clara
  { id: "clara-1to1", tutorSlug: "clara-montgomery-abernethy", kind: "one-to-one", title: "History and Politics lessons", description: "Essay structure, source analysis and the reading that makes an argument stand out.", subject: "History", level: "GCSE & A-level", minutes: 60, price: 50 },
  { id: "clara-group", tutorSlug: "clara-montgomery-abernethy", kind: "group", title: "The source question, step by step", description: "A small class on provenance, content and context, with a past source paper marked together at the end.", subject: "History", level: "GCSE", minutes: 60, price: 15, places: 8 },
  { id: "clara-debate", tutorSlug: "clara-montgomery-abernethy", kind: "own", ownKind: { label: "Debate club", booked: "dated" }, title: "Should the voting age be 16?", description: "A friendly debate on a current question. Students prepare one side, argue it, then swap. Good practice for Politics essays and for speaking up.", subject: "Politics", level: "GCSE & A-level", minutes: 60, price: 10, places: 10 },
  // Nora (full: no Enquiries, but her dated mock still runs)
  { id: "nora-1to1", tutorSlug: "nora-lewis", kind: "one-to-one", title: "Physics and Maths lessons", description: "Physical intuition first, then the maths to match.", subject: "Physics", level: "A-level", minutes: 60, price: 60 },
  { id: "nora-mock", tutorSlug: "nora-lewis", kind: "mock", title: "GCSE Physics Paper 2", description: "A full Paper 2 worked live, with the calculations written out line by line.", subject: "Physics", level: "GCSE", minutes: 105, price: 20, places: 40 },
];

export const offeringById = (id: string) => offerings.find((o) => o.id === id);

// A dated Session of a bookable offering.
export type Session = {
  id: string;
  offeringId: string;
  startsAt: string; // ISO, UK time
  placesTaken: number;
};

export const sessions: Session[] = [
  { id: "s1", offeringId: "sophie-group", startsAt: "2027-01-12T17:00:00", placesTaken: 4 },
  { id: "s2", offeringId: "maya-workshop", startsAt: "2027-01-14T18:00:00", placesTaken: 11 },
  { id: "s3", offeringId: "clara-group", startsAt: "2027-01-19T17:30:00", placesTaken: 8 },
  { id: "s4", offeringId: "maya-mock", startsAt: "2027-01-24T10:00:00", placesTaken: 17 },
  { id: "s5", offeringId: "amina-workshop", startsAt: "2027-01-28T18:00:00", placesTaken: 3 },
  { id: "s5b", offeringId: "clara-debate", startsAt: "2027-02-02T18:00:00", placesTaken: 4 },
  { id: "s6", offeringId: "sophie-mock", startsAt: "2027-02-06T10:00:00", placesTaken: 9 },
  { id: "s7", offeringId: "sophie-group", startsAt: "2027-02-09T17:00:00", placesTaken: 1 },
  { id: "s8", offeringId: "nora-mock", startsAt: "2027-02-20T10:00:00", placesTaken: 22 },
  { id: "s9", offeringId: "clara-group", startsAt: "2027-02-23T17:30:00", placesTaken: 2 },
  { id: "s10", offeringId: "maya-mock", startsAt: "2027-03-07T10:00:00", placesTaken: 5 },
  { id: "s11", offeringId: "amina-course", startsAt: "2027-03-29T18:00:00", placesTaken: 6 },
  // Already run: these show under "Past classes".
  { id: "p1", offeringId: "maya-mock", startsAt: "2026-12-06T10:00:00", placesTaken: 28 },
  { id: "p2", offeringId: "sophie-group", startsAt: "2026-12-01T17:00:00", placesTaken: 6 },
  { id: "p3", offeringId: "clara-debate", startsAt: "2026-11-24T18:00:00", placesTaken: 9 },
  { id: "p4", offeringId: "amina-workshop", startsAt: "2026-11-12T18:00:00", placesTaken: 12 },
  { id: "p5", offeringId: "nora-mock", startsAt: "2026-11-01T10:00:00", placesTaken: 37 },
  { id: "p6", offeringId: "maya-workshop", startsAt: "2026-10-15T18:00:00", placesTaken: 16 },
];

export type SessionView = Session & { offering: Offering; tutor: ProtoTutor; placesLeft: number };

export function viewSession(session: Session): SessionView {
  const offering = offeringById(session.offeringId)!;
  const tutor = tutorBySlug(offering.tutorSlug)!;
  return { ...session, offering, tutor, placesLeft: Math.max(0, (offering.places ?? 0) - session.placesTaken) };
}

export const isPast = (s: Session) => new Date(s.startsAt).getTime() <= Date.now();

// Soonest first.
export const upcomingSessions = () =>
  sessions.filter((s) => !isPast(s)).map(viewSession).sort((a, b) => a.startsAt.localeCompare(b.startsAt));

// Most recent first.
export const pastSessions = () =>
  sessions.filter(isPast).map(viewSession).sort((a, b) => b.startsAt.localeCompare(a.startsAt));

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
