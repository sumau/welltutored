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
  classesTable,
  servicesTable,
  tutorsTable,
  workspaceAccountsTable,
} from "../../../src/models";
import contentRouter from "../../../src/api/routes/content";
import classesRouter from "../../../src/api/routes/classes";
import workspaceRouter from "../../../src/api/routes/workspace";
import { publicTutorSlug } from "../../../src/domain/tutor-slugs";

// Only this file creates Classes, so the public lists hold only its own; its
// Tutors' names carry the run id to keep other files' Tutors apart.
const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const tutorName = `Classes Tutor ${runId}`;
const otherTutorName = `Classes Other ${runId}`;
const draftTutorName = `Classes Draft ${runId}`;
const tutorNames = [tutorName, otherTutorName, draftTutorName];
const tutorUserId = `classes-tutor-${runId}`;
const otherUserId = `classes-other-${runId}`;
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

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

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

const asTutor = (method: string, body?: unknown) => ({
  method,
  as: tutorUserId,
  body: body === undefined ? undefined : JSON.stringify(body),
});

function classInput(overrides: Record<string, unknown> = {}) {
  return {
    way: "workshop",
    title: `Circle theorems ${runId}`,
    description: "Eight theorems, and how to spot which one a question wants.",
    subject: "Maths",
    level: "GCSE",
    minutes: 90,
    startsAt: "2027-07-14T18:00",
    ...overrides,
  };
}

async function insertService(owner: number, way: typeof servicesTable.$inferInsert.way) {
  const [service] = await db
    .insert(servicesTable)
    .values({ tutorId: owner, way })
    .onConflictDoNothing()
    .returning();
  return service;
}

function classRow(
  serviceId: number,
  title: string,
  startsAt: Date,
  endsAt: Date | null = null,
): typeof classesTable.$inferInsert {
  return {
    serviceId,
    title: `${title} ${runId}`,
    description: "A class for this isolated run.",
    subject: "Maths",
    level: "GCSE",
    minutes: 60,
    startsAt,
    endsAt,
  };
}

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
      () => ({ userId, sessionId: userId ? "classes-session" : null, tokenType: "session_token" }),
      { [Symbol.for("@clerk/express.auth")]: true },
    );
    Object.assign(req, { auth });
    next();
  });
  app.use("/api", contentRouter);
  app.use("/api", classesRouter);
  app.use("/api", workspaceRouter);
  server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address === "object");
  baseUrl = `http://127.0.0.1:${address.port}`;

  await cleanUp();
  const tutorDefaults = {
    initials: "CT",
    subject: "Maths",
    university: "University of Leeds",
    qualification: "MMath",
    bio: "A maths tutor for this isolated classes run.",
    teachingPoints: [{ title: "Clarity", body: "We make every step of the method visible." }],
    rate: "40",
    availability: "Weekday evenings",
  };
  const rows = await db
    .insert(tutorsTable)
    .values([
      { ...tutorDefaults, slug: `classes-tutor-${runId}`, name: tutorName, profileStatus: "published", tint: `#${runId.slice(0, 6)}` },
      { ...tutorDefaults, slug: `classes-other-${runId}`, name: otherTutorName, profileStatus: "published", tint: `#${runId.slice(6, 12)}` },
      { ...tutorDefaults, slug: `classes-draft-${runId}`, name: draftTutorName, profileStatus: "draft", tint: `#${runId.slice(3, 9)}` },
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

test("a way arranged by Enquiry needs a length; saving it again changes the one Service", async () => {
  const missing = await request("/api/workspace/services/one-to-one", asTutor("PUT", { note: "Hi" }));
  assert.equal(missing.status, 400);

  const first = await request("/api/workspace/services/one-to-one", asTutor("PUT", { minutes: 60, pricePence: 4500 }));
  assert.equal(first.status, 200);
  const second = await request(
    "/api/workspace/services/one-to-one",
    asTutor("PUT", { minutes: 45, pricePence: null, note: "  Essay planning.  " }),
  );
  assert.equal(second.status, 200);
  assert.equal(second.body.id, first.body.id);
  assert.deepEqual(
    { minutes: second.body.minutes, pricePence: second.body.pricePence, note: second.body.note },
    { minutes: 45, pricePence: null, note: "Essay planning." },
  );

  const dated = await request("/api/workspace/services/workshop", asTutor("PUT", { minutes: 90, pricePence: 2000 }));
  assert.equal(dated.status, 200);
  assert.deepEqual({ minutes: dated.body.minutes, pricePence: dated.body.pricePence }, { minutes: null, pricePence: null });

  await assert.rejects(
    db.insert(servicesTable).values({ tutorId, way: "one-to-one" }),
    "a second Service of the same way to learn is rejected",
  );
});

test("a Class on a way arranged by Enquiry, or on a way not offered, is rejected", async () => {
  const onOneToOne = await request("/api/workspace/classes", asTutor("POST", classInput({ way: "one-to-one" })));
  assert.equal(onOneToOne.status, 400);

  const notOffered = await request("/api/workspace/classes", asTutor("POST", classInput({ way: "revision-course" })));
  assert.equal(notOffered.status, 400);

  const endsFirst = await request(
    "/api/workspace/classes",
    asTutor("POST", classInput({ endsAt: "2027-07-14T17:59" })),
  );
  assert.equal(endsFirst.status, 400);
});

test("a summer date round-trips at the same UK clock time", async () => {
  await request("/api/workspace/services/workshop", asTutor("PUT", {}));
  const created = await request("/api/workspace/classes", asTutor("POST", classInput()));
  assert.equal(created.status, 201);
  assert.equal(created.body.startsAt, "2027-07-14T18:00");
  assert.equal(created.body.endsAt, null);
  assert.equal(created.body.places, "accepting");
  assert.equal(created.body.meetings, 1);

  const workspace = await request("/api/workspace/services", { as: tutorUserId });
  const workshop = workspace.body.find((service: any) => service.way === "workshop");
  assert.equal(workshop.classes.find((item: any) => item.id === created.body.id).startsAt, "2027-07-14T18:00");

  const publicClass = await request(`/api/classes/${created.body.id}`);
  assert.equal(publicClass.status, 200);
  assert.equal(publicClass.body.startsAt, "2027-07-14T17:00:00.000Z");
  assert.equal(publicClass.body.tutorSlug, publicTutorSlug(tutorName));

  const updated = await request(
    `/api/workspace/classes/${created.body.id}`,
    asTutor("PATCH", { endsAt: "2027-07-21T19:30", places: "limited" }),
  );
  assert.equal(updated.status, 200);
  assert.equal(updated.body.endsAt, "2027-07-21T19:30");
  assert.equal(updated.body.places, "limited");
  assert.equal(updated.body.startsAt, "2027-07-14T18:00");
});

test("a Tutor can't change another Tutor's Classes", async () => {
  const otherService = await insertService(otherTutorId, "walking-talking-mock");
  const [otherClass] = await db
    .insert(classesTable)
    .values(classRow(otherService.id, "Other's mock", new Date(Date.now() + 10 * DAY)))
    .returning();

  const edit = await request(`/api/workspace/classes/${otherClass.id}`, asTutor("PATCH", { title: "Mine now" }));
  assert.equal(edit.status, 403);
  const remove = await request(`/api/workspace/classes/${otherClass.id}`, asTutor("DELETE"));
  assert.equal(remove.status, 403);

  const otherWorkspace = await request("/api/workspace/services", { as: otherUserId });
  assert.deepEqual(otherWorkspace.body.map((service: any) => service.way), ["walking-talking-mock"]);
  assert.equal(otherWorkspace.body[0].classes[0].title, `Other's mock ${runId}`);
});

test("unticking a Service deletes its Classes", async () => {
  await request("/api/workspace/services/topic-block", asTutor("PUT", {}));
  const created = await request("/api/workspace/classes", asTutor("POST", classInput({ way: "topic-block", meetings: 3 })));
  assert.equal(created.status, 201);

  const untick = await request("/api/workspace/services/topic-block", asTutor("DELETE"));
  assert.equal(untick.status, 204);
  const again = await request("/api/workspace/services/topic-block", asTutor("DELETE"));
  assert.equal(again.status, 404);

  const rows = await db.select().from(classesTable).where(inArray(classesTable.id, [created.body.id]));
  assert.equal(rows.length, 0);
});

test("upcoming and past split by end time, past capped at six, unpublished Tutors hidden", async () => {
  const now = Date.now();
  const course = await insertService(tutorId, "revision-course");
  const draftService = await insertService(draftTutorId, "revision-course");
  await db.delete(classesTable).where(inArray(classesTable.serviceId, [course.id, draftService.id]));

  const pastRows = Array.from({ length: 7 }, (_, index) =>
    classRow(course.id, `Past ${index}`, new Date(now - (index + 2) * DAY)),
  );
  const [running, ended, ...past] = await db
    .insert(classesTable)
    .values([
      classRow(course.id, "Running course", new Date(now - DAY), new Date(now + DAY)),
      classRow(course.id, "Ended course", new Date(now - 3 * DAY), new Date(now - HOUR)),
      ...pastRows,
    ])
    .returning();
  const [draftClass] = await db
    .insert(classesTable)
    .values(classRow(draftService.id, "Draft tutor's course", new Date(now + 5 * DAY)))
    .returning();

  const { body } = await request("/api/classes");
  const upcomingIds = body.upcoming.map((item: any) => item.id);
  const pastIds = body.past.map((item: any) => item.id);

  assert(upcomingIds.includes(running.id), "a started but unended course is upcoming");
  assert(!upcomingIds.includes(ended.id));
  assert(!upcomingIds.includes(draftClass.id), "an unpublished Tutor's Class is hidden");
  assert.equal(body.past.length, 6);
  assert.deepEqual(pastIds, [ended, ...past.slice(0, 5)].map((row) => row.id));

  const runningClass = await request(`/api/classes/${running.id}`);
  assert.equal(runningClass.status, 200);
  assert.equal((await request(`/api/classes/${ended.id}`)).status, 404);
  assert.equal((await request(`/api/classes/${draftClass.id}`)).status, 404);

  const profile = await request(`/api/tutors/${publicTutorSlug(tutorName)}`);
  assert.equal(profile.status, 200);
  assert.deepEqual(
    profile.body.services.map((service: any) => service.way),
    ["one-to-one", "workshop", "revision-course"],
  );
  assert(profile.body.classes.some((item: any) => item.id === running.id));
  assert(!profile.body.classes.some((item: any) => item.id === ended.id));
});

test("GET /ways-to-learn lists every way, with only published Tutors", async () => {
  await insertService(draftTutorId, "workshop");
  const { status, body } = await request("/api/ways-to-learn");
  assert.equal(status, 200);
  assert.deepEqual(
    body.map((item: any) => item.booking),
    ["enquiry", "enquiry", "dated", "dated", "dated", "dated"],
  );
  const workshop = body.find((item: any) => item.way === "workshop");
  const names = workshop.tutors.map((tutor: any) => tutor.name);
  assert(names.includes(tutorName));
  assert(!names.includes(draftTutorName));
  assert.equal(workshop.anchor, "workshops");
});
