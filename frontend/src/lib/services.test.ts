import assert from "node:assert/strict";
import test from "node:test";
import type { WorkspaceService } from "@/client";
import {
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
