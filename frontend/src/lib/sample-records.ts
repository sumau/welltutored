import type { Service, Tutor } from "@/client";

/** What a test may change, plus the fields its kind of record adds, such as `profileStatus`. */
type Changes<Base, Kind extends Base> = Partial<Base> & Omit<Kind, keyof Base>;

/** A complete Tutor for a test, with any changes to it. */
export function makeTutor<Kind extends Tutor = Tutor>(changes: Changes<Tutor, Kind>): Kind {
  const tutor: Tutor = {
    id: 1,
    slug: "alice-smith",
    name: "Alice Smith",
    firstName: "Alice",
    lastName: "Smith",
    initials: "AS",
    subjects: ["English"],
    profileSummary: "A supportive English tutor.",
    university: "University of Oxford",
    qualification: "BA English",
    experience: "",
    education: "",
    teachingIntro: "Clear explanations and practical guidance.",
    teachingPoints: [
      { title: "Clarity", body: "Lessons are structured around the student's goals." },
    ],
    availability: "Weekday evenings after 4pm",
    intake: "accepting",
    tint: "#123456",
    resources: [],
  };
  return { ...tutor, ...changes } as Tutor as Kind;
}

/** A complete Service for a test, an undated one-to-one, with any changes to it. */
export function makeService<Kind extends Service = Service>(changes: Changes<Service, Kind>): Kind {
  const service: Service = {
    id: 1,
    way: "one-to-one",
    title: null,
    note: null,
    description: null,
    subject: null,
    level: null,
    pricePence: null,
    priceUnit: null,
    minutes: null,
    intake: "accepting",
    maxStudents: null,
    startsAt: null,
    endsAt: null,
    meetings: null,
    schedule: null,
  };
  return { ...service, ...changes } as Service as Kind;
}
