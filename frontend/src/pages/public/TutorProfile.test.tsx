import assert from "node:assert/strict";
import test from "node:test";
import type * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import type { Service, Tutor, TutorProfile } from "@/client";
import { makeService, makeTutor } from "@/lib/sample-records";
import {
  backgroundEntries,
  TutorBackground,
  TutorEnquiry,
  TutorPastServices,
  TutorResources,
  TutorServices,
  TutorTeachingPoints,
} from "./TutorProfile";

const fullTutor: Tutor = makeTutor({
  id: 2,
  slug: "maya-shah",
  name: "Maya Shah",
  firstName: "Maya",
  lastName: "Shah",
  initials: "MS",
  subjects: ["Maths"],
  profileSummary: "A thoughtful mathematics tutor.",
  university: "University of Cambridge",
  qualification: "BA Mathematics",
  experience: "Sep 2018 – Present | Maths teacher, Example School",
  education: "Sep 2014 – Jun 2017 | BA Mathematics, University of Cambridge",
  intake: "full",
});

test("full tutor profiles explain the enquiry restriction without rendering a form", () => {
  const markup = renderToStaticMarkup(
    <Router ssrPath="/tutors/maya-shah">
      <TutorEnquiry tutor={fullTutor} />
    </Router>,
  );

  assert.match(markup, /data-testid="tutor-enquiry-unavailable"/);
  assert.match(markup, /Maya Shah is not currently accepting enquiries/);
  assert.doesNotMatch(markup, /data-testid="enquiry-form"/);
  assert.doesNotMatch(markup, /data-testid="button-submit-enquiry"/);
  assert.doesNotMatch(markup, /<form/);
  assert.match(markup, /data-testid="tutor-enquiry-other-tutors"/);
  assert.doesNotMatch(markup, /data-testid="tutor-enquiry-link"/);
});

test("an accepting tutor's profile ends with a link to /enquire with her chosen, not a form", () => {
  const markup = renderToStaticMarkup(
    <Router ssrPath="/tutors/maya-shah">
      <TutorEnquiry tutor={{ ...fullTutor, intake: "accepting" }} />
    </Router>,
  );

  assert.match(markup, /<a data-testid="tutor-enquiry-link" href="\/enquire\?tutor=maya-shah"/);
  assert.match(markup, /Ask about lessons with Maya/);
  assert.doesNotMatch(markup, /<form/);
  assert.doesNotMatch(markup, /data-testid="tutor-enquiry-unavailable"/);
  assert.doesNotMatch(markup, /data-testid="safeguarding-note"/);
});
test("tutor profiles show experience and education when the tutor has given them", () => {
  const markup = renderToStaticMarkup(<TutorBackground tutor={fullTutor} />);

  assert.match(markup, /data-testid="tutor-experience"/);
  assert.match(markup, /Maths teacher, Example School/);
  assert.match(markup, /data-testid="tutor-education"/);
  assert.match(markup, /BA Mathematics, University of Cambridge/);
});

test("tutor profiles show only the background the tutor has given", () => {
  const markup = renderToStaticMarkup(<TutorBackground tutor={{ ...fullTutor, experience: "" }} />);

  assert.doesNotMatch(markup, /data-testid="tutor-experience"/);
  assert.match(markup, /data-testid="tutor-education"/);
});

test("tutor profiles hide the background section when both are empty", () => {
  const markup = renderToStaticMarkup(
    <TutorBackground tutor={{ ...fullTutor, experience: "", education: "" }} />,
  );

  assert.equal(markup, "");
});

test("tutor profiles hide published resources while public resources are off", () => {
  const markup = renderToStaticMarkup(
    <TutorResources
      tutor={{
        ...fullTutor,
        resources: [
          {
            id: 7,
            slug: "proof-by-induction",
            title: "Proof by induction",
            subject: "Mathematics",
            level: "A-level",
            type: "Guide",
            excerpt: "A short guide.",
            readMinutes: 5,
            tutorSlug: fullTutor.slug,
            tutorName: fullTutor.name,
            tutorTint: fullTutor.tint,
            publishedAt: "2026-10-01T00:00:00.000Z",
            tint: "#654321",
          },
        ],
      }}
    />,
  );

  assert.equal(markup, "");
});

test("background entries split their dates from the role", () => {
  assert.deepEqual(
    backgroundEntries(
      "Sep 2018 – Present | Maths teacher\nRan the maths club.\n\nJul 2017 | Intern",
    ),
    [
      { dates: "Sep 2018 – Present", title: "Maths teacher", detail: "Ran the maths club." },
      { dates: "Jul 2017", title: "Intern", detail: "" },
    ],
  );
});

test("background entries without dates show as written", () => {
  assert.deepEqual(backgroundEntries("Taught for ten years\nin two schools."), [
    { dates: "", title: "", detail: "Taught for ten years\nin two schools." },
  ]);
});

const oneToOne: Service = makeService({
  id: 7,
  note: "Weekly lessons on your own set texts.",
  level: "GCSE",
  pricePence: 4500,
  priceUnit: "per-lesson",
  minutes: 60,
});

const ways = [
  {
    way: "one-to-one" as const,
    label: "One-to-one",
    plural: "One-to-one lessons",
    short: "",
    description: "",
    tutors: [],
  },
  {
    way: "workshop" as const,
    label: "Workshop",
    plural: "Workshops",
    short: "",
    description: "",
    tutors: [],
  },
];

const profile: TutorProfile = {
  ...fullTutor,
  intake: "accepting",
  services: [oneToOne],
  pastServices: [],
};

function render(element: React.ReactElement) {
  return renderToStaticMarkup(<Router ssrPath="/tutors/maya-shah">{element}</Router>);
}

test("each current Service is a card linking to the enquiry page, with her Availability in place of a date", () => {
  const markup = render(<TutorServices tutor={profile} ways={ways} />);
  assert.match(markup, /Learning with Maya/);
  assert.match(markup, /href="\/enquire\?tutor=maya-shah&amp;service=7"/);
  assert.match(markup, /One-to-one lessons/);
  assert.match(markup, /Weekday evenings after 4pm/);
  assert.doesNotMatch(markup, /Times to suit you/);
  assert.match(markup, /1 hr\u00a0· £45 per lesson/);
  assert.match(markup, /Places available/);
});

test("a card gives the most students between the length and the price", () => {
  const group: Service = { ...oneToOne, maxStudents: 6 };
  const markup = render(<TutorServices tutor={{ ...profile, services: [group] }} ways={ways} />);
  assert.match(markup, /GCSE\u00a0· 1 hr\u00a0· Up to 6 students\u00a0· £45 per lesson/);
});

test("an undated card reads Times to suit you when she has no Availability", () => {
  const markup = render(<TutorServices tutor={{ ...profile, availability: "" }} ways={ways} />);
  assert.match(markup, /Times to suit you/);
});

test("a card that opens the enquiry page has the disc arrow", () => {
  const markup = render(<TutorServices tutor={{ ...profile, services: [oneToOne] }} ways={ways} />);
  assert.match(markup, /href="\/enquire/);
  assert.match(markup, /data-testid="disc-arrow"/);
});

test("a full tutor's cards aren't links and read Full", () => {
  const markup = render(<TutorServices tutor={{ ...profile, intake: "full" }} ways={ways} />);
  assert.doesNotMatch(markup, /href="\/enquire/);
  assert.doesNotMatch(markup, /disc-arrow/);
  assert.match(markup, /data-testid="service-card-pill"[^>]*>.*Full</);
  assert.match(markup, /Maya is full for now/);
});

test("a card shows the Service's level and subject together", () => {
  const service: Service = { ...oneToOne, level: "GCSE", subject: "Maths" };
  const markup = render(<TutorServices tutor={{ ...profile, services: [service] }} ways={ways} />);
  assert.match(markup, />GCSE Maths\u00a0· /);
});

test("no current Services hides the section", () => {
  assert.equal(render(<TutorServices tutor={{ ...profile, services: [] }} ways={ways} />), "");
});

test("past Services are grey Took place cards that aren't links", () => {
  const past: Service = {
    ...oneToOne,
    id: 9,
    way: "workshop",
    title: "Essay planning",
    startsAt: "2026-01-10",
  };
  const markup = render(
    <TutorPastServices tutor={{ ...profile, pastServices: [past] }} ways={ways} />,
  );
  assert.match(markup, /Took place/);
  assert.match(markup, /Essay planning/);
  // The leaf carries the year, so a past date can't pass for one coming up.
  assert.match(markup, /data-testid="service-card-year"[^>]*> 2026</);
  assert.doesNotMatch(markup, /href="\/enquire/);
});

test("an upcoming dated card leaves the year off its leaf", () => {
  const upcoming: Service = {
    ...oneToOne,
    id: 11,
    way: "workshop",
    title: "Essay planning",
    startsAt: "2099-03-04",
  };
  const markup = render(<TutorServices tutor={{ ...profile, services: [upcoming] }} ways={ways} />);
  assert.match(markup, /data-testid="service-card-date"/);
  assert.doesNotMatch(markup, /service-card-year/);
});

test("teaching points show only those filled in, and none hides the section", () => {
  const tutor = {
    ...fullTutor,
    teachingPoints: [
      { title: "Clarity", body: "Structured lessons." },
      { title: "", body: "" },
    ],
  };
  const markup = render(<TutorTeachingPoints tutor={tutor} />);
  assert.match(markup, /How Maya teaches/);
  assert.equal((markup.match(/<article/g) ?? []).length, 1);
  assert.equal(render(<TutorTeachingPoints tutor={{ ...fullTutor, teachingPoints: [] }} />), "");
});

test("About is headed with her name, over her Experience and Education", () => {
  const markup = render(<TutorBackground tutor={fullTutor} />);
  assert.match(markup, /About Maya/);
  assert.match(markup, /Maths teacher/);
});
