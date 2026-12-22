import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import http from "node:http";
import test, { after, before } from "node:test";
import express from "express";
import { inArray } from "drizzle-orm";
import { clerkClient } from "@clerk/express";
import { db, pool } from "../../../src/core/db";
import {
  servicesTable,
  tutorsTable,
  workspaceAccountsTable,
} from "../../../src/models";
import subjectsRouter from "../../../src/api/routes/subjects";
import { SUBJECTS } from "../../../src/domain/subjects";
import contentRouter from "../../../src/api/routes/content";
import servicesRouter from "../../../src/api/routes/services";
import workspaceRouter from "../../../src/api/routes/workspace";
import { publicTutorSlug } from "../../../src/domain/tutor-slugs";
import { ukDate } from "../../../src/domain/uk-time";
import { WAYS_TO_LEARN } from "../../../src/domain/ways-to-learn";

// Public lists can hold other files' Services, so every check on them looks
// only at this run's Tutors, whose names carry the run id.
const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const tutorName = `Services Tutor ${runId}`;
const otherTutorName = `Services Other ${runId}`;
const draftTutorName = `Services Draft ${runId}`;
const tutorNames = [tutorName, otherTutorName, draftTutorName];
const tutorUserId = `services-tutor-${runId}`;
const otherUserId = `services-other-${runId}`;
const userIds = [tutorUserId, otherUserId];

const clerkUsersPrototype = Object.getPrototypeOf(clerkClient.users) as {
  getUser: typeof clerkClient.users.getUser;
};
const originalGetUser = clerkUsersPrototype.getUser;

let server: http.Server;
let baseUrl: string;
let tutorId: number;
let otherTutorId: number;
let draftTutorId: number;

const DAY = 24 * 3_600_000;
/** The UK calendar day `days` from today. */
const fromNow = (days: number) => ukDate(new Date(Date.now() + days * DAY));

async function request<T = any>(
  path: string,
  init: RequestInit & { as?: string } = {},
): Promise<{ status: number; body: T }> {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json");
  if (init.as) headers.set("x-test-user", init.as);
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers });
  const body = (response.status === 204 ? null : await response.json()) as T;
  return { status: response.status, body };
}

const as = (userId: string, method: string, body?: unknown) => ({
  method,
  as: userId,
  body: body === undefined ? undefined : JSON.stringify(body),
});
const asTutor = (method: string, body?: unknown) => as(tutorUserId, method, body);

async function insertServices(rows: (typeof servicesTable.$inferInsert)[]) {
  return db.insert(servicesTable).values(rows).returning();
}

const ownTutors = new Set(tutorNames);
type Listed = { id: number; tutorName: string; tutorSlug: string };
const ownIds = (items: Listed[]) =>
  items.filter((item) => ownTutors.has(item.tutorName)).map((item) => item.id);

async function cleanUp() {
  await db.delete(workspaceAccountsTable).where(inArray(workspaceAccountsTable.clerkUserId, userIds));
  await db.delete(tutorsTable).where(inArray(tutorsTable.name, tutorNames));
}

before(async () => {
  clerkUsersPrototype.getUser = (async (userId: string) => ({
    id: userId,
    firstName: userId,
    lastName: "",
    primaryEmailAddressId: `${userId}-email`,
    emailAddresses: [
      {
        id: `${userId}-email`,
        emailAddress: `${userId}@example.test`,
        verification: { status: "verified" },
      },
    ],
  })) as unknown as typeof originalGetUser;

  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    const header = req.headers["x-test-user"];
    const userId = typeof header === "string" ? header : null;
    const auth = Object.assign(
      () => ({ userId, sessionId: userId ? "services-session" : null, tokenType: "session_token" }),
      { [Symbol.for("@clerk/express.auth")]: true },
    );
    Object.assign(req, { auth });
    next();
  });
  app.use("/api", contentRouter);
  app.use("/api", servicesRouter);
  app.use("/api", subjectsRouter);
  app.use("/api", workspaceRouter);
  server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address === "object");
  baseUrl = `http://127.0.0.1:${address.port}`;

  await cleanUp();
  const tutorDefaults = {
    initials: "ST",
    subjects: ["Maths"],
    university: "University of Leeds",
    qualification: "MMath",
    teachingPoints: [{ title: "Clarity", body: "We make every step of the method visible." }],
    availability: "Weekday evenings",
  };
  const rows = await db
    .insert(tutorsTable)
    .values([
      { ...tutorDefaults, slug: `services-tutor-${runId}`, name: tutorName, profileStatus: "published", tint: `#${runId.slice(0, 6)}` },
      { ...tutorDefaults, slug: `services-other-${runId}`, name: otherTutorName, profileStatus: "published", tint: `#${runId.slice(6, 12)}` },
      { ...tutorDefaults, slug: `services-draft-${runId}`, name: draftTutorName, profileStatus: "draft", tint: `#${runId.slice(3, 9)}` },
    ])
    .returning({ id: tutorsTable.id });
  [tutorId, otherTutorId, draftTutorId] = rows.map((row) => row.id);

  await db.insert(workspaceAccountsTable).values([
    { clerkUserId: tutorUserId, email: `${tutorUserId}@example.test`, displayName: tutorName, role: "tutor", tutorId },
    { clerkUserId: otherUserId, email: `${otherUserId}@example.test`, displayName: otherTutorName, role: "tutor", tutorId: otherTutorId },
  ]);
});

after(async () => {
  clerkUsersPrototype.getUser = originalGetUser;
  await cleanUp();
  server.close();
  await once(server, "close");
  await pool.end();
});

test("the Workspace needs a signed-in Tutor", async () => {
  const response = await request("/api/workspace/services");
  assert.equal(response.status, 401);
});

test("a Service's subject is one from the list, or empty", async () => {
  const listed = await request<string[]>("/api/subjects");
  assert.deepEqual(listed.body, [...SUBJECTS]);

  const create = (subject: string | null) =>
    request("/api/workspace/services", asTutor("POST", { way: "one-to-one", subject }));
  const chosen = await create("Physics");
  assert.equal(chosen.status, 201);
  assert.equal(chosen.body.subject, "Physics");
  const all = await create("");
  assert.equal(all.status, 201);
  assert.equal(all.body.subject, null);
  const unlisted = await create("Combined Science: Physics");
  assert.equal(unlisted.status, 400);
  assert.equal(unlisted.body.error, "Choose a subject from the list.");

  // An update that leaves the subject out keeps it.
  const url = `/api/workspace/services/${chosen.body.id}`;
  const renamed = await request(url, asTutor("PATCH", { title: "Forces" }));
  assert.equal(renamed.body.subject, "Physics");
  assert.equal((await request(url, asTutor("PATCH", { subject: "Forces" }))).status, 400);

  for (const { body } of [chosen, all]) {
    await request(`/api/workspace/services/${body.id}`, asTutor("DELETE"));
  }
});

test("a new Service stores blank text as null and drops meetings when undated", async () => {
  const created = await request(
    "/api/workspace/services",
    asTutor("POST", {
      way: "one-to-one",
      title: "   ",
      note: "  Close reading and timed practice.  ",
      minutes: 60,
      pricePence: 5500,
      priceUnit: "per-lesson",
      meetings: 4,
      schedule: "Tuesdays",
    }),
  );
  assert.equal(created.status, 201);
  assert.deepEqual(
    {
      way: created.body.way,
      title: created.body.title,
      note: created.body.note,
      intake: created.body.intake,
      meetings: created.body.meetings,
      schedule: created.body.schedule,
      startsAt: created.body.startsAt,
      ended: created.body.ended,
    },
    {
      way: "one-to-one",
      title: null,
      note: "Close reading and timed practice.",
      intake: "accepting",
      meetings: null,
      schedule: null,
      startsAt: null,
      ended: false,
    },
  );
});

test("dates are UK clock times, stored as the instant", async () => {
  const created = await request(
    "/api/workspace/services",
    asTutor("POST", {
      way: "revision-course",
      startsAt: "2027-07-14",
      endsAt: "2027-07-28",
      meetings: 3,
      schedule: "Wednesdays 18:00–19:30",
    }),
  );
  assert.equal(created.status, 201);
  assert.equal(created.body.startsAt, "2027-07-14");
  assert.equal(created.body.endsAt, "2027-07-28");
  assert.equal(created.body.meetings, 3);

  const [row] = await db
    .select()
    .from(servicesTable)
    .where(inArray(servicesTable.id, [created.body.id]));
  assert.equal(row.startsAt, "2027-07-14");
});

test("the Workspace rejects a Service that doesn't hold together", async () => {
  const cases: Record<string, unknown>[] = [
    { way: "workshop", note: "x".repeat(141) },
    { way: "workshop", priceUnit: "total" },
    { way: "workshop", endsAt: "2027-07-14" },
    { way: "workshop", startsAt: "2027-07-14", endsAt: "2027-07-13" },
    { way: "workshop", startsAt: "2027-02-30" },
    { way: "workshop", startsAt: "2027-07-14T18:00" },
    { way: "workshop", maxStudents: 0 },
    { way: "chess" },
  ];
  for (const body of cases) {
    const response = await request("/api/workspace/services", asTutor("POST", body));
    assert.equal(response.status, 400, JSON.stringify(body));
  }

  const longest = await request(
    "/api/workspace/services",
    asTutor("POST", { way: "workshop", note: "x".repeat(140), pricePence: 0, priceUnit: "total" }),
  );
  assert.equal(longest.status, 201);
  await request(`/api/workspace/services/${longest.body.id}`, asTutor("DELETE"));
});

test("an update changes only what it's given, checked against what's there", async () => {
  const created = await request(
    "/api/workspace/services",
    asTutor("POST", { way: "workshop", title: "Circle theorems", pricePence: 1500, startsAt: "2027-07-14" }),
  );
  const path = `/api/workspace/services/${created.body.id}`;

  const updated = await request(path, asTutor("PATCH", { intake: "limited", title: null }));
  assert.equal(updated.status, 200);
  assert.deepEqual(
    { title: updated.body.title, intake: updated.body.intake, pricePence: updated.body.pricePence, startsAt: updated.body.startsAt },
    { title: null, intake: "limited", pricePence: 1500, startsAt: "2027-07-14" },
  );

  const endBeforeStart = await request(path, asTutor("PATCH", { endsAt: "2027-07-13" }));
  assert.equal(endBeforeStart.status, 400);
  const unitWithoutPrice = await request(path, asTutor("PATCH", { pricePence: null, priceUnit: "total" }));
  assert.equal(unitWithoutPrice.status, 400);

  const undated = await request(path, asTutor("PATCH", { startsAt: null, meetings: 2 }));
  assert.equal(undated.status, 200);
  assert.deepEqual({ startsAt: undated.body.startsAt, meetings: undated.body.meetings }, { startsAt: null, meetings: null });
});

test("a Tutor can't see, change or delete another Tutor's Service", async () => {
  const created = await request("/api/workspace/services", asTutor("POST", { way: "pair" }));
  const path = `/api/workspace/services/${created.body.id}`;

  const list = await request<{ id: number }[]>("/api/workspace/services", as(otherUserId, "GET"));
  assert.equal(list.body.some((item) => item.id === created.body.id), false);
  assert.equal((await request(path, as(otherUserId, "PATCH", { title: "Mine" }))).status, 404);
  assert.equal((await request(path, as(otherUserId, "DELETE"))).status, 404);

  assert.equal((await request(path, asTutor("DELETE"))).status, 204);
  assert.equal((await request(path, asTutor("DELETE"))).status, 404);
});

test("public pages show current and past Services by published Tutors only", async () => {
  await db.delete(servicesTable).where(inArray(servicesTable.tutorId, [tutorId, otherTutorId, draftTutorId]));
  const [ongoingPair, ongoingOne, underWay, today, soon, later, ended, endedLonger, otherPast, draftSoon] =
    await insertServices([
      { tutorId, way: "pair", title: `Pair ${runId}` },
      { tutorId, way: "one-to-one", title: `One ${runId}` },
      { tutorId, way: "group", title: `Under way ${runId}`, startsAt: fromNow(-3), endsAt: fromNow(4) },
      { tutorId, way: "workshop", title: `Today ${runId}`, startsAt: fromNow(0) },
      { tutorId, way: "workshop", title: `Soon ${runId}`, startsAt: fromNow(2) },
      { tutorId, way: "walking-talking-mock", title: `Later ${runId}`, startsAt: fromNow(10) },
      { tutorId, way: "workshop", title: `Ended ${runId}`, startsAt: fromNow(-1) },
      { tutorId, way: "revision-course", title: `Ended longer ${runId}`, startsAt: fromNow(-20), endsAt: fromNow(-5) },
      { tutorId: otherTutorId, way: "workshop", title: `Other past ${runId}`, startsAt: fromNow(-2) },
      { tutorId: draftTutorId, way: "workshop", title: `Draft ${runId}`, startsAt: fromNow(3) },
    ]);

  const profile = await request(`/api/tutors/${publicTutorSlug(tutorName)}`);
  assert.equal(profile.status, 200);
  assert.deepEqual(
    profile.body.services.map((item: { id: number }) => item.id),
    [ongoingOne.id, ongoingPair.id, underWay.id, today.id, soon.id, later.id],
  );
  assert.deepEqual(
    profile.body.pastServices.map((item: { id: number }) => item.id),
    [ended.id, endedLonger.id],
  );
  assert.equal((await request(`/api/tutors/${publicTutorSlug(draftTutorName)}`)).status, 404);

  const upcoming = await request<Listed[]>("/api/services?when=upcoming");
  assert.equal(upcoming.status, 200);
  assert.deepEqual(ownIds(upcoming.body), [underWay.id, today.id, soon.id, later.id]);
  assert.equal(ownIds(upcoming.body).includes(draftSoon.id), false);
  assert.equal(
    upcoming.body.find((item) => item.id === soon.id)?.tutorSlug,
    publicTutorSlug(tutorName),
  );

  const past = await request<Listed[]>("/api/services?when=past");
  assert.deepEqual(ownIds(past.body), [ended.id, otherPast.id, endedLonger.id]);

  assert.equal((await request("/api/services")).status, 400);
});

test("a listed Service covers its own subject, or all its Tutor's when it has none", async () => {
  await db.update(tutorsTable).set({ subjects: ["Maths", "Physics"] }).where(inArray(tutorsTable.id, [otherTutorId]));
  const rows = await insertServices([
    { tutorId: otherTutorId, way: "workshop", subject: "Chemistry", startsAt: fromNow(5) },
    { tutorId: otherTutorId, way: "workshop", startsAt: fromNow(6) },
  ]);
  const listed = await request<{ id: number; subject: string | null; subjects: string[] }[]>("/api/services?when=upcoming");
  const shown = rows.map(({ id }) => {
    const item = listed.body.find((service) => service.id === id);
    return [item?.subject, item?.subjects];
  });
  assert.deepEqual(shown, [
    ["Chemistry", ["Chemistry"]],
    [null, ["Maths", "Physics"]],
  ]);
  await db.delete(servicesTable).where(inArray(servicesTable.id, rows.map(({ id }) => id)));
});

test("each way to learn lists the published Tutors with a current Service of it", async () => {
  const response = await request<{ way: string; tutors: { name: string }[] }[]>("/api/ways-to-learn");
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.map((item) => item.way), [...WAYS_TO_LEARN]);

  const tutorsOf = (way: string) =>
    response.body
      .find((item) => item.way === way)!
      .tutors.map((tutor) => tutor.name)
      .filter((name) => ownTutors.has(name));
  assert.deepEqual(tutorsOf("workshop"), [tutorName]);
  assert.deepEqual(tutorsOf("one-to-one"), [tutorName]);
  assert.deepEqual(tutorsOf("revision-course"), []);
});

test("the Workspace lists every one of the Tutor's Services, marking the ended", async () => {
  const response = await request<{ title: string; ended: boolean }[]>("/api/workspace/services", asTutor("GET"));
  assert.equal(response.status, 200);
  const ended = response.body.filter((item) => item.ended).map((item) => item.title);
  assert.deepEqual(ended.sort(), [`Ended ${runId}`, `Ended longer ${runId}`].sort());
  assert.equal(response.body[0].title, `One ${runId}`);
});

test("a Tutor's Intake follows her Services everywhere it is shown", async () => {
  await db.delete(servicesTable).where(inArray(servicesTable.tutorId, [tutorId, otherTutorId]));
  type Named = { name: string; intake: string };
  const slug = publicTutorSlug(tutorName);
  const shown = async () => {
    const [list, profile, session] = await Promise.all([
      request<Named[]>("/api/tutors"),
      request<Named>(`/api/tutors/${slug}`),
      request<{ tutor: Named }>("/api/workspace/me", asTutor("GET")),
    ]);
    return [
      list.body.find((tutor) => tutor.name === tutorName)?.intake,
      profile.body.intake,
      session.body.tutor.intake,
    ];
  };
  assert.deepEqual(await shown(), ["full", "full", "full"]);

  const oneToOne = await request("/api/workspace/services", asTutor("POST", { way: "one-to-one", intake: "limited" }));
  assert.deepEqual(await shown(), ["limited", "limited", "limited"]);

  // An open Service that starts today can't be booked, so it doesn't count.
  const workshop = await request(
    "/api/workspace/services",
    asTutor("POST", { way: "workshop", intake: "accepting", startsAt: fromNow(0) }),
  );
  assert.deepEqual(await shown(), ["limited", "limited", "limited"]);
  const listed = await request<{ id: number; tutorIntake: string }[]>("/api/services?when=upcoming");
  assert.equal(listed.body.find((item) => item.id === workshop.body.id)?.tutorIntake, "limited");

  await request(`/api/workspace/services/${workshop.body.id}`, asTutor("PATCH", { startsAt: fromNow(2) }));
  assert.deepEqual(await shown(), ["accepting", "accepting", "accepting"]);

  // Another Tutor's Services make no difference to hers.
  await request("/api/workspace/services", as(otherUserId, "POST", { way: "pair", intake: "accepting" }));
  await request(`/api/workspace/services/${workshop.body.id}`, asTutor("DELETE"));
  await request(`/api/workspace/services/${oneToOne.body.id}`, asTutor("DELETE"));
  assert.deepEqual(await shown(), ["full", "full", "full"]);
});
