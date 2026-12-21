import assert from "node:assert/strict";
import test from "node:test";
import type { Service, WorkspaceService } from "@/client";
import {
  formatDay,
  formatLength,
  formatMaxStudents,
  formatMonth,
  formatServicePrice,
  formatShape,
  formatWhen,
  publicServiceState,
  serviceEnquiryMessage,
  serviceEnquirySubject,
  duplicateServiceForm,
  formToServiceInput,
  newServiceForm,
  serviceStatus,
  serviceTitle,
  serviceToForm,
  ukNow,
} from "./services";

const workshop: WorkspaceService = {
  id: 4,
  way: "workshop",
  title: "Essay writing",
  note: "Planning and timing.",
  description: null,
  subject: "English",
  level: "GCSE",
  pricePence: 4550,
  priceUnit: "total",
  minutes: 90,
  intake: "limited",
  maxStudents: 6,
  startsAt: "2027-01-12T18:00",
  endsAt: null,
  meetings: 1,
  schedule: null,
  ended: false,
};

test("a new Service is an undated one-to-one, 60 minutes, Places available", () => {
  const input = formToServiceInput(newServiceForm());

  assert.equal(input.way, "one-to-one");
  assert.equal(input.minutes, 60);
  assert.equal(input.intake, "accepting");
  assert.equal(input.startsAt, null);
  assert.equal(input.pricePence, null);
  assert.equal(input.priceUnit, null);
  assert.equal(input.title, null);
});

test("a Service survives a round trip through the editor", () => {
  const { ended, id, ...fields } = workshop;
  void ended;
  void id;
  assert.deepEqual(formToServiceInput(serviceToForm(workshop)), fields);
});

test("prices are entered in pounds and sent in pence; Free sends 0 with no unit", () => {
  const form = serviceToForm(workshop);
  assert.equal(form.price, "45.50");

  assert.equal(formToServiceInput({ ...form, price: "45" }).pricePence, 4500);
  assert.deepEqual(
    (({ pricePence, priceUnit }) => ({ pricePence, priceUnit }))(
      formToServiceInput({ ...form, free: true }),
    ),
    { pricePence: 0, priceUnit: null },
  );
  assert.equal(serviceToForm({ ...workshop, pricePence: 0 }).free, true);
  assert.equal(formToServiceInput({ ...form, price: "" }).priceUnit, null);
});

test("unticking Runs on set dates clears the dates, meetings and schedule", () => {
  const input = formToServiceInput({
    ...serviceToForm(workshop),
    dated: false,
    schedule: "Tuesdays",
  });

  assert.equal(input.startsAt, null);
  assert.equal(input.endsAt, null);
  assert.equal(input.meetings, null);
  assert.equal(input.schedule, null);
});

test("Duplicate keeps every field but the dates, resets intake and stays on set dates", () => {
  const copy = duplicateServiceForm(workshop);

  assert.equal(copy.dated, true);
  assert.equal(copy.startsAt, "");
  assert.equal(copy.endsAt, "");
  assert.equal(copy.intake, "accepting");
  assert.equal(copy.title, "Essay writing");
  assert.equal(copy.meetings, "1");
});

test("an untitled Service shows its Way to learn's name", () => {
  const ways = [{ way: "one-to-one" as const, plural: "One-to-one lessons" }];

  assert.equal(serviceTitle({ way: "one-to-one", title: null }, ways), "One-to-one lessons");
  assert.equal(serviceTitle({ way: "one-to-one", title: "  " }, ways), "One-to-one lessons");
  assert.equal(serviceTitle(workshop, ways), "Essay writing");
});

test("the Workspace list says Took place, then Under way, then the Service's Intake", () => {
  const now = "2027-01-12T18:30";

  assert.deepEqual(serviceStatus({ ...workshop, ended: true }, now), { label: "Took place", muted: true });
  assert.deepEqual(serviceStatus(workshop, now), { label: "Under way", muted: true });
  assert.deepEqual(serviceStatus(workshop, "2027-01-12T17:59"), { label: "Few places left", muted: false });
  assert.deepEqual(serviceStatus({ ...workshop, startsAt: null }, now), { label: "Few places left", muted: false });
});

test("ukNow reads the UK clock, an hour ahead of UTC in summer", () => {
  assert.equal(ukNow(new Date("2027-07-01T12:05:00Z")), "2027-07-01T13:05");
  assert.equal(ukNow(new Date("2027-01-01T12:05:00Z")), "2027-01-01T12:05");
});

const ways = [
  { way: "workshop" as const, label: "Workshop", plural: "Workshops" },
  { way: "pair" as const, label: "Pair", plural: "Pair lessons" },
];

const publicWorkshop: Service = {
  ...workshop,
  // 18:00 on the UK clock in January (GMT).
  startsAt: "2027-01-12T18:00:00.000Z",
  endsAt: null,
};

test("prices read per lesson, in total, free, or ask", () => {
  assert.equal(formatServicePrice({ pricePence: 4500, priceUnit: "per-lesson" }), "£45 per lesson");
  assert.equal(formatServicePrice({ pricePence: 4550, priceUnit: "total" }), "£45.50 in total");
  assert.equal(formatServicePrice({ pricePence: 0, priceUnit: null }), "Free");
  assert.equal(formatServicePrice({ pricePence: null, priceUnit: null }), "Ask about price");
});

test("lengths, meeting counts and most students read plainly", () => {
  assert.equal(formatLength(45), "45 min");
  assert.equal(formatLength(60), "1 hr");
  assert.equal(formatLength(90), "1 hr 30 min");
  assert.equal(formatShape({ minutes: 90, meetings: 4 }), "4 × 1 hr 30 min");
  assert.equal(formatShape({ minutes: null, meetings: 3 }), "3 × lessons");
  assert.equal(formatShape({ minutes: 60, meetings: 1 }), "1 hr");
  assert.equal(formatMaxStudents({ maxStudents: 6 }), "Up to 6 students");
  assert.equal(formatMaxStudents({ maxStudents: 1 }), "1 student");
  assert.equal(formatMaxStudents({ maxStudents: null }), "");
});

test("public dates show on the UK clock, summer time included", () => {
  assert.equal(formatDay(publicWorkshop.startsAt!), "Tue 12 Jan");
  assert.equal(formatDay(publicWorkshop.startsAt!, false), "Tue 12");
  assert.equal(formatMonth(publicWorkshop.startsAt!), "January 2027");
  assert.equal(formatWhen(publicWorkshop), "18:00–19:30");
  // 23:30 UTC on 31 May is 00:30 on 1 June in London.
  assert.equal(formatDay("2027-05-31T23:30:00.000Z"), "Tue 1 Jun");
  assert.equal(formatWhen({ startsAt: "2027-05-31T23:30:00.000Z", endsAt: null, minutes: null, schedule: null }), "00:30");
  assert.equal(
    formatWhen({ startsAt: "2027-03-02T18:00:00.000Z", endsAt: "2027-03-23T19:30:00.000Z", minutes: 90, schedule: null }),
    "until Tue 23 Mar",
  );
  // A run into the next year names the year it ends in.
  assert.equal(
    formatWhen({ startsAt: "2026-12-01T18:00:00.000Z", endsAt: "2027-01-12T19:30:00.000Z", minutes: 90, schedule: null }),
    "until Tue 12 Jan 2027",
  );
  assert.equal(
    formatWhen({ startsAt: "2027-03-02T18:00:00.000Z", endsAt: "2027-03-23T19:30:00.000Z", minutes: 90, schedule: "Tuesdays 18:00" }),
    "Tuesdays 18:00",
  );
});

test("a public card's state: took place, under way, full, then its own Intake", () => {
  const before = new Date("2027-01-01T00:00:00Z");
  const during = new Date("2027-01-20T00:00:00Z");
  const after = new Date("2027-03-01T00:00:00Z");
  const run = { startsAt: "2027-01-12T18:00:00Z", endsAt: "2027-02-02T19:30:00Z", intake: "full" as const };
  assert.equal(publicServiceState(run, "accepting", after), "took-place");
  assert.equal(publicServiceState(run, "accepting", during), "under-way");
  assert.equal(publicServiceState(run, "accepting", before), "full");
  assert.equal(publicServiceState({ ...run, intake: "limited" }, "full", before), "full");
  assert.equal(publicServiceState({ ...run, intake: "limited" }, "accepting", before), "limited");
  // A one-off ends at its start, so it never shows as under way.
  assert.equal(publicServiceState({ ...run, endsAt: null }, "accepting", during), "took-place");
  assert.equal(publicServiceState({ startsAt: null, endsAt: null, intake: "accepting" }, "limited", after), "accepting");
});

test("the enquiry about a Service names it, its dates, and a subject that's never blank", () => {
  assert.equal(
    serviceEnquiryMessage(publicWorkshop, "Maya", ways),
    'Hi Maya,\nI\'d like to book a place on "Essay writing" (workshop) on Tuesday 12 January at 18:00.',
  );
  assert.equal(
    serviceEnquiryMessage({ ...publicWorkshop, endsAt: "2027-02-02T19:30:00Z" }, "Maya", ways),
    'Hi Maya,\nI\'d like to book a place on "Essay writing" (workshop) starting Tuesday 12 January.',
  );
  assert.equal(
    serviceEnquiryMessage({ ...publicWorkshop, way: "pair", title: null, startsAt: null }, "Maya", ways),
    "Hi Maya,\nI'd like to find out more about pair lessons with you.",
  );
  assert.equal(serviceEnquirySubject(publicWorkshop, ways), "GCSE English");
  assert.equal(serviceEnquirySubject({ ...publicWorkshop, level: null, subject: null }, ways), "Essay writing");
  assert.equal(serviceEnquirySubject({ ...publicWorkshop, level: " ", subject: null, title: null }, ways), "Workshops");
});
