import { and, eq, inArray } from "drizzle-orm";
import { db } from "./core/db";
import {
  resourcesTable,
  servicesTable,
  tutorsTable,
  type ResourceSectionRow,
} from "./models";
import { normalizeResourceType } from "./domain/resource-types";
import type { WayToLearn } from "./domain/ways-to-learn";

const tutorSeeds = [
  {
    slug: "maya-shah",
    name: "Maya Shah",
    firstName: "Maya",
    lastName: "Shah",
    initials: "MS",
    subject: "English Literature & essay writing",
    university: "University of Cambridge",
    qualification: "First-class BA (Hons), English",
    experience: [
      "Sep 2021 – Present | Private English tutor",
      "GCSE and A-level English Literature and Language, with a focus on essay writing.",
      "",
      "Sep 2018 – Jul 2021 | English teacher, a secondary school in Cambridge",
      "Taught Key Stage 3 to A level and ran the sixth-form debating society.",
      "",
      "Jul 2017 – Aug 2017 | Editorial intern, an educational publisher",
    ].join("\n"),
    education: [
      "Sep 2017 – Jul 2018 | PGCE Secondary English, University of Cambridge",
      "",
      "Oct 2014 – Jun 2017 | University of Cambridge",
      "BA (Hons) English, First Class",
      "",
      "Sep 2012 – Jun 2014 | A levels",
      "English Literature (A*), History (A*), French (A)",
    ].join("\n"),
    profileSummary:
      "Maya helps GCSE and A-level English students turn half-formed ideas into clear, confident arguments they can make their own.",
    teachingIntro:
      "Sessions are built around conversation. Maya asks careful questions, follows the interesting thread, and helps students turn a half-formed thought into an argument they can stand behind.",
    teachingPoints: [
      {
        title: "Start with why",
        body: "Before reaching for a structure, Maya wants to know what you noticed, and why it stayed with you.",
      },
      {
        title: "Make it yours",
        body: "There are no model paragraphs to copy. She helps you build language that sounds like you at your most clear.",
      },
      {
        title: "Edit kindly",
        body: "Feedback is specific and usable: one sentence, one choice, one small next step at a time.",
      },
    ],
    availability: "Weekday evenings after 4pm and Saturday mornings",
    intake: "accepting" as const,
    tint: "#D98F7F",
    sortOrder: 1,
  },
  {
    slug: "sophie-williams",
    name: "Sophie Williams",
    firstName: "Sophie",
    lastName: "Williams",
    initials: "SW",
    subject: "Mathematics & Chemistry",
    university: "University of Oxford",
    qualification: "MChem, Chemistry",
    experience: [
      "Sep 2020 – Present | Private maths and chemistry tutor",
      "GCSE and A-level students, including exam preparation and Oxbridge interview practice.",
      "",
      "Sep 2017 – Aug 2020 | Analytical chemist, a pharmaceutical company",
      "Developed and validated test methods, and trained new laboratory staff.",
      "",
      "Oct 2016 – Jun 2017 | Volunteer maths mentor, a local secondary school",
    ].join("\n"),
    profileSummary:
      "Sophie helps GCSE and A-level students make sense of maths and chemistry by making difficult ideas feel manageable and connected.",
    teachingIntro:
      "Sessions are calm, structured and practical. Sophie breaks difficult problems into steps, then gives students space to test their own reasoning and build confidence.",
    teachingPoints: [
      {
        title: "Find the first step",
        body: "Sophie helps you identify the information you already have before deciding which method fits the problem.",
      },
      {
        title: "Think it through",
        body: "You will explain each step in your own words, so the method becomes something you understand rather than a pattern you memorise.",
      },
      {
        title: "Practise with purpose",
        body: "Each example has a job: strengthen a foundation, expose a gap, or prepare you for the next challenge.",
      },
    ],
    availability: "Tuesday to Thursday, 5pm to 8pm",
    intake: "limited" as const,
    tint: "#D8B267",
    sortOrder: 2,
  },
  {
    slug: "amina-patel",
    name: "Amina Patel",
    firstName: "Amina",
    lastName: "Patel",
    initials: "AP",
    subject: "Biology & Psychology",
    university: "University of Edinburgh",
    qualification: "BSc (Hons), Neuroscience",
    profileSummary:
      "Amina helps GCSE and A-level students connect complex biology and psychology ideas through clear explanations and memorable examples.",
    teachingIntro:
      "Sessions are curious, visual and rooted in understanding. Amina helps students connect the detail of a topic to the bigger picture, then practise explaining it in their own words.",
    teachingPoints: [
      {
        title: "See the whole picture",
        body: "Amina starts by connecting new ideas to what you already know, so facts have somewhere useful to land.",
      },
      {
        title: "Explain it simply",
        body: "If you can explain a process clearly, you understand it. Amina uses diagrams and conversation to find the clearest version.",
      },
      {
        title: "Remember with meaning",
        body: "Revision becomes more memorable when examples, processes and vocabulary are connected rather than learned in isolation.",
      },
    ],
    availability: "Weekends, plus Monday and Wednesday after school",
    intake: "accepting" as const,
    tint: "#B5A1CC",
    sortOrder: 3,
  },
  {
    slug: "clara-montgomery-abernethy",
    name: "Clara Montgomery-Abernethy",
    firstName: "Clara",
    lastName: "Montgomery-Abernethy",
    initials: "CM",
    subject: "History & Politics",
    university: "London School of Economics",
    qualification: "BA (Hons), History",
    profileSummary:
      "Clara helps GCSE and A-level students turn detailed reading into confident arguments, with structure that makes complex ideas feel manageable.",
    teachingIntro:
      "Clara's sessions begin with the question behind the question. Together, you will test interpretations, organise evidence and shape an argument that feels precise and genuinely yours.",
    teachingPoints: [
      {
        title: "Question the evidence",
        body: "Clara helps you notice what a source says, what it assumes and how much weight it can really carry.",
      },
      {
        title: "Build the thread",
        body: "Strong essays are easier to write when each point has a clear job. Clara helps you plan the line of thought before the prose.",
      },
      {
        title: "Speak it first",
        body: "Talking through an idea often reveals the argument hiding inside it. Clara uses discussion to help you find your clearest phrasing.",
      },
    ],
    availability: "Weekday afternoons from 3:30pm, and some Sunday mornings",
    intake: "limited" as const,
    tint: "#83B7B0",
    sortOrder: 4,
  },
  {
    slug: "nora-lewis",
    name: "Nora Lewis",
    firstName: "Nora",
    lastName: "Lewis",
    initials: "NL",
    subject: "Physics & Mathematics",
    university: "University of Bristol",
    qualification: "BSc (Hons), Physics",
    profileSummary:
      "Nora helps GCSE and A-level students make difficult physics and mathematics ideas feel clear, connected and manageable.",
    teachingIntro:
      "Nora's sessions are calm and practical. She breaks complex ideas into smaller steps, then gives students time to test their understanding and build confidence.",
    teachingPoints: [
      {
        title: "Start with the picture",
        body: "Nora uses diagrams and plain language to make the shape of a problem visible before choosing a formula.",
      },
      {
        title: "Work it through",
        body: "Each step is explained and checked, so students can see why a method works rather than memorising a pattern.",
      },
      {
        title: "Build confidence",
        body: "Practice focuses on the next useful challenge, helping students recognise their progress as well as their gaps.",
      },
    ],
    intake: "full" as const,
    profileStatus: "published" as const,
    tint: "#C7A6A0",
    sortOrder: 5,
  },
];

type ResourceSeed = {
  slug: string;
  tutorSlug: string;
  title: string;
  subject: string;
  level: string;
  type: string;
  readMinutes: number;
  excerpt: string;
  body: string;
  sections: ResourceSectionRow[];
  publishedAt: string;
  tint: string;
};

const resourceSeeds: ResourceSeed[] = [
  {
    slug: "how-to-write-an-introduction",
    tutorSlug: "maya-shah",
    title: "How to write an introduction that answers the question",
    subject: "English",
    level: "GCSE & A-level",
    type: "Guide",
    readMinutes: 8,
    excerpt:
      "A practical way to move from a blank page to a clear, purposeful opening paragraph.",
    body:
      "A strong introduction does not need to sound impressive. It needs to show that you understand the question and know where your argument is going.",
    sections: [
      {
        id: "begin-with-question",
        heading: "Begin with the question",
        body: "Underline the words that tell you what kind of judgement is needed. Your opening should respond to those words directly.",
      },
      {
        id: "make-a-claim",
        heading: "Make one clear claim",
        body: "Give the reader the main idea your essay will test. It can be nuanced, but it should still be possible to disagree with it.",
      },
      {
        id: "leave-room",
        heading: "Leave yourself room to think",
        body: "An introduction is a promise, not a prison. Use language that gives your argument room to develop.",
      },
    ],
    publishedAt: "2026-09-10",
    tint: "#e7c4b3",
  },
  {
    slug: "kinder-way-to-revise",
    tutorSlug: "maya-shah",
    title: "A kinder way to revise for A-levels",
    subject: "Study habits",
    level: "A-level",
    type: "Study note",
    readMinutes: 6,
    excerpt:
      "Small, repeatable changes that make revision feel less like a last-minute emergency.",
    body:
      "Revision works best when it is repeatable. A short plan you can return to is more useful than an ambitious plan you avoid.",
    sections: [
      {
        id: "small-start",
        heading: "Start smaller than you think",
        body: "Choose one topic and one useful action. A twenty-minute review completed today is better than a perfect timetable postponed.",
      },
      {
        id: "active",
        heading: "Make recall active",
        body: "Close the book and retrieve what you know. Then use your notes to repair the gaps.",
      },
    ],
    publishedAt: "2026-09-08",
    tint: "#c8d8c8",
  },
  {
    slug: "algebra-stops-behaving",
    tutorSlug: "sophie-williams",
    title: "What to do when the algebra stops behaving",
    subject: "Maths",
    level: "GCSE & A-level",
    type: "Study note",
    readMinutes: 5,
    excerpt:
      "A calm reset for the point where a familiar method suddenly stops making sense.",
    body:
      "When algebra becomes confusing, return to the line before the confusion. Most mistakes become visible when each operation is named clearly.",
    sections: [
      {
        id: "slow-line",
        heading: "Slow down one line",
        body: "Write the operation beside the step: expand, collect, divide, substitute. This makes hidden jumps easier to find.",
      },
      {
        id: "check",
        heading: "Check with a simple value",
        body: "Try a small number in the original expression and your result. If they disagree, you know exactly where to look.",
      },
    ],
    publishedAt: "2026-09-06",
    tint: "#e0d1b8",
  },
  {
    slug: "chemistry-mark-scheme",
    tutorSlug: "sophie-williams",
    title: "The chemistry mark scheme, translated",
    subject: "Chemistry",
    level: "A-level",
    type: "Revision notes",
    readMinutes: 7,
    excerpt:
      "How to recognise the precise language examiners reward without making every answer sound rehearsed.",
    body:
      "Mark schemes reward scientific precision. The aim is not to memorise whole sentences, but to know which relationships and conditions must be stated.",
    sections: [
      {
        id: "command",
        heading: "Read the command word",
        body: "Explain, describe and calculate ask for different kinds of evidence. Match the structure of your answer to the instruction.",
      },
      {
        id: "keywords",
        heading: "Use key terms in context",
        body: "A technical term earns credit when it explains the relationship in the question, not when it appears as an isolated word.",
      },
    ],
    publishedAt: "2026-09-04",
    tint: "#d7c9b3",
  },
];

type ServiceSeed = Omit<typeof servicesTable.$inferInsert, "tutorId" | "way"> & {
  tutorSlug: string;
  way: WayToLearn;
};

/** A date this many days after the seed runs, at the given UTC hour. */
function daysFromNow(days: number, hour: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

// Services under most ways to learn, with pair lessons and revision courses
// left out of the current ones so the public pages also show ways nobody
// offers. Dates are counted from the first boot: upcoming ones a few weeks to
// a few months ahead, past ones up to ten weeks back.
const serviceSeeds = (): ServiceSeed[] => [
  ...["maya-shah", "sophie-williams", "amina-patel", "clara-montgomery-abernethy", "nora-lewis"].map(
    (tutorSlug): ServiceSeed => ({
      tutorSlug,
      way: "one-to-one",
      pricePence: 5000,
      priceUnit: "per-lesson",
      minutes: 60,
    }),
  ),
  {
    tutorSlug: "amina-patel",
    way: "group",
    title: "A-level Biology weekly group",
    description: "A small group working through the AQA course week by week, with exam questions every session.",
    subject: "Biology",
    level: "A-level",
    pricePence: 2200,
    priceUnit: "per-lesson",
    minutes: 75,
    maxStudents: 5,
    schedule: "Tuesdays, 6pm",
  },
  {
    tutorSlug: "nora-lewis",
    way: "group",
    title: "Electricity in three weeks",
    note: "Three evening lessons on circuits, for students who keep losing marks on them.",
    description: "Circuits, resistance and power: the topic students most often lose marks on, in three short lessons.",
    subject: "Physics",
    level: "GCSE",
    pricePence: 6000,
    priceUnit: "total",
    minutes: 60,
    maxStudents: 5,
    startsAt: daysFromNow(21, 18),
    endsAt: daysFromNow(35, 19),
    meetings: 3,
    schedule: "Weekly, 6pm",
  },
  {
    tutorSlug: "maya-shah",
    way: "workshop",
    title: "Writing a strong essay introduction",
    description: "One session on opening an English Literature essay: framing the question, a clear argument, and getting to the point.",
    subject: "English Literature",
    level: "GCSE",
    pricePence: 2000,
    priceUnit: "total",
    minutes: 90,
    maxStudents: 8,
    startsAt: daysFromNow(48, 10),
  },
  {
    tutorSlug: "sophie-williams",
    way: "walking-talking-mock",
    title: "AQA Chemistry Paper 1",
    description: "I sit a real past paper live and talk through every decision. Follow along and ask questions.",
    subject: "Chemistry",
    level: "GCSE Higher Tier",
    pricePence: 1000,
    priceUnit: "total",
    minutes: 105,
    startsAt: daysFromNow(131, 9),
  },
  // Past Services, for the Past sections on What's on and the profiles.
  {
    tutorSlug: "sophie-williams",
    way: "walking-talking-mock",
    title: "AQA Maths Paper 1",
    description: "I sit a real past paper live and talk through every decision. Follow along and ask questions.",
    subject: "Mathematics",
    level: "GCSE Higher Tier",
    pricePence: 1000,
    priceUnit: "total",
    minutes: 90,
    startsAt: daysFromNow(-14, 10),
  },
  {
    tutorSlug: "maya-shah",
    way: "workshop",
    title: "Unseen poetry: a way in",
    note: "A calm method for the poem you have never seen before.",
    subject: "English Literature",
    level: "GCSE",
    pricePence: 2000,
    priceUnit: "total",
    minutes: 90,
    maxStudents: 8,
    startsAt: daysFromNow(-30, 10),
  },
  {
    tutorSlug: "clara-montgomery-abernethy",
    way: "revision-course",
    title: "Half-term History revision",
    description: "Four linked sessions on the Tudors paper, with timed exam questions done together.",
    subject: "History",
    level: "A-level",
    pricePence: 16000,
    priceUnit: "total",
    minutes: 120,
    maxStudents: 6,
    startsAt: daysFromNow(-55, 9),
    endsAt: daysFromNow(-52, 11),
    meetings: 4,
    schedule: "Monday to Thursday mornings",
  },
  {
    tutorSlug: "amina-patel",
    way: "group",
    title: "Cell biology in three weeks",
    note: "Three lessons on cell structure, transport and division.",
    subject: "Biology",
    level: "GCSE",
    pricePence: 6000,
    priceUnit: "total",
    minutes: 60,
    maxStudents: 5,
    startsAt: daysFromNow(-70, 17),
    endsAt: daysFromNow(-56, 18),
    meetings: 3,
    schedule: "Weekly, 5pm",
  },
  // More past Services, so every Tutor's first screen has its four tiles.
  {
    tutorSlug: "maya-shah",
    way: "walking-talking-mock",
    title: "AQA English Literature Paper 2",
    description: "I write answers to a real past paper live and talk through every choice.",
    subject: "English Literature",
    level: "GCSE",
    pricePence: 1000,
    priceUnit: "total",
    minutes: 105,
    startsAt: daysFromNow(-45, 10),
  },
  {
    tutorSlug: "sophie-williams",
    way: "workshop",
    title: "Required practicals in one morning",
    description: "Every GCSE Chemistry required practical, what examiners ask about it, and how to answer.",
    subject: "Chemistry",
    level: "GCSE",
    pricePence: 2500,
    priceUnit: "total",
    minutes: 150,
    maxStudents: 8,
    startsAt: daysFromNow(-38, 9),
  },
  {
    tutorSlug: "amina-patel",
    way: "walking-talking-mock",
    title: "AQA Biology Paper 1",
    description: "I sit a real past paper live and talk through every decision. Follow along and ask questions.",
    subject: "Biology",
    level: "A-level",
    pricePence: 1200,
    priceUnit: "total",
    minutes: 120,
    startsAt: daysFromNow(-21, 10),
  },
  {
    tutorSlug: "clara-montgomery-abernethy",
    way: "workshop",
    title: "Source questions without panic",
    description: "One session on reading a source for provenance, purpose and value, with practice questions.",
    subject: "History",
    level: "A-level",
    pricePence: 2500,
    priceUnit: "total",
    minutes: 90,
    maxStudents: 8,
    startsAt: daysFromNow(-18, 10),
  },
  {
    tutorSlug: "clara-montgomery-abernethy",
    way: "walking-talking-mock",
    title: "Edexcel History Paper 1",
    description: "I plan and write a real past paper live and talk through every judgement.",
    subject: "History",
    level: "A-level",
    pricePence: 1200,
    priceUnit: "total",
    minutes: 120,
    startsAt: daysFromNow(-62, 9),
  },
  {
    tutorSlug: "nora-lewis",
    way: "workshop",
    title: "Forces and motion graphs",
    description: "One session on reading and drawing distance–time and velocity–time graphs.",
    subject: "Physics",
    level: "GCSE",
    pricePence: 2000,
    priceUnit: "total",
    minutes: 90,
    maxStudents: 8,
    startsAt: daysFromNow(-25, 10),
  },
  {
    tutorSlug: "nora-lewis",
    way: "walking-talking-mock",
    title: "AQA Physics Paper 1",
    description: "I sit a real past paper live and talk through every decision. Follow along and ask questions.",
    subject: "Physics",
    level: "GCSE Higher Tier",
    pricePence: 1000,
    priceUnit: "total",
    minutes: 105,
    startsAt: daysFromNow(-48, 10),
  },
];

export async function ensureSeedContent(): Promise<void> {
  await db.insert(tutorsTable).values(tutorSeeds).onConflictDoNothing();

  for (const tutor of tutorSeeds) {
    await db
      .update(tutorsTable)
      .set({
        firstName: tutor.firstName,
        lastName: tutor.lastName,
      })
      .where(
        and(
          eq(tutorsTable.slug, tutor.slug),
          eq(tutorsTable.firstName, ""),
        ),
      );
    await db
      .update(tutorsTable)
      .set({
        teachingIntro: tutor.teachingIntro,
        teachingPoints: tutor.teachingPoints,
      })
      .where(
        and(
          eq(tutorsTable.slug, tutor.slug),
          eq(tutorsTable.teachingIntro, ""),
        ),
      );
    await db
      .update(tutorsTable)
      .set({
        profileSummary: tutor.profileSummary,
      })
      .where(
        and(
          eq(tutorsTable.slug, tutor.slug),
          eq(tutorsTable.profileSummary, ""),
        ),
      );
    if (tutor.experience || tutor.education) {
      await db
        .update(tutorsTable)
        .set({
          experience: tutor.experience ?? "",
          education: tutor.education ?? "",
        })
        .where(
          and(
            eq(tutorsTable.slug, tutor.slug),
            eq(tutorsTable.experience, ""),
            eq(tutorsTable.education, ""),
          ),
        );
    }
  }

  const tutors = await db
    .select({ id: tutorsTable.id, slug: tutorsTable.slug })
    .from(tutorsTable)
    .where(inArray(tutorsTable.slug, tutorSeeds.map((tutor) => tutor.slug)));
  const tutorIds = new Map(tutors.map((tutor) => [tutor.slug, tutor.id]));

  const resources = resourceSeeds.map(({ tutorSlug, ...resource }) => {
    const tutorId = tutorIds.get(tutorSlug);
    if (!tutorId) {
      throw new Error(`Cannot seed resource without tutor: ${tutorSlug}`);
    }
    return { ...resource, tutorId };
  });

  await db.insert(resourcesTable).values(resources).onConflictDoNothing();

  // A Service has no natural key, so seed one only where its Tutor has none
  // with the same way and title yet. This leaves a Tutor's own Services alone.
  const serviceKey = (service: { tutorId: number; way: string; title?: string | null }) =>
    `${service.tutorId}:${service.way}:${service.title ?? ""}`;
  const existingServices = await db
    .select({ tutorId: servicesTable.tutorId, way: servicesTable.way, title: servicesTable.title })
    .from(servicesTable)
    .where(inArray(servicesTable.tutorId, [...tutorIds.values()]));
  const taken = new Set(existingServices.map(serviceKey));
  const services = serviceSeeds().flatMap(({ tutorSlug, ...service }) => {
    const tutorId = tutorIds.get(tutorSlug);
    if (!tutorId) {
      throw new Error(`Cannot seed service without tutor: ${tutorSlug}`);
    }
    return taken.has(serviceKey({ ...service, tutorId })) ? [] : [{ ...service, tutorId }];
  });
  if (services.length > 0) {
    await db.insert(servicesTable).values(services);
  }

  const storedResources = await db
    .select({ id: resourcesTable.id, type: resourcesTable.type })
    .from(resourcesTable);
  for (const resource of storedResources) {
    const normalizedType = normalizeResourceType(resource.type);
    if (normalizedType !== resource.type) {
      await db
        .update(resourcesTable)
        .set({ type: normalizedType })
        .where(eq(resourcesTable.id, resource.id));
    }
  }
}