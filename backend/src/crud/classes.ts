import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "../core/db";
import { classesTable, servicesTable, tutorsTable } from "../models";
import type { WayToLearn } from "../domain/ways-to-learn";

export type Service = typeof servicesTable.$inferSelect;
export type Class = typeof classesTable.$inferSelect;

/** When a Class ends: its `ends_at`, or its start when it has none. */
const classEnd = sql`coalesce(${classesTable.endsAt}, ${classesTable.startsAt})`;

/** A Class with its way to learn and the Tutor who runs it. */
const classWithTutor = {
  class: classesTable,
  way: servicesTable.way,
  tutor: {
    id: tutorsTable.id,
    name: tutorsTable.name,
    tint: tutorsTable.tint,
    intake: tutorsTable.intake,
  },
};

function selectPublishedClasses() {
  return db
    .select(classWithTutor)
    .from(classesTable)
    .innerJoin(servicesTable, eq(classesTable.serviceId, servicesTable.id))
    .innerJoin(tutorsTable, eq(servicesTable.tutorId, tutorsTable.id));
}

const isPublishedTutor = eq(tutorsTable.profileStatus, "published");

/** Published Tutors' Classes that haven't ended, soonest first; one Tutor's when given. */
export function listUpcomingClasses(now: Date, tutorIds?: number[]) {
  return selectPublishedClasses()
    .where(
      and(
        isPublishedTutor,
        gte(classEnd, now),
        tutorIds ? inArray(tutorsTable.id, tutorIds) : undefined,
      ),
    )
    .orderBy(asc(classesTable.startsAt), asc(classesTable.id));
}

/** Published Tutors' most recently ended Classes, latest first. */
export function listPastClasses(now: Date, limit: number) {
  return selectPublishedClasses()
    .where(and(isPublishedTutor, lt(classEnd, now)))
    .orderBy(desc(classEnd), desc(classesTable.id))
    .limit(limit);
}

/** A published Tutor's Class that hasn't ended. */
export async function findUpcomingClass(id: number, now: Date) {
  const [row] = await selectPublishedClasses()
    .where(and(eq(classesTable.id, id), isPublishedTutor, gte(classEnd, now)))
    .limit(1);
  return row;
}

/** Published Tutors' Services, for the given Tutors, or every published Tutor's. */
export function listPublishedServices(tutorIds?: number[]) {
  return db
    .select({
      service: servicesTable,
      tutor: {
        name: tutorsTable.name,
        tint: tutorsTable.tint,
        sortOrder: tutorsTable.sortOrder,
      },
    })
    .from(servicesTable)
    .innerJoin(tutorsTable, eq(servicesTable.tutorId, tutorsTable.id))
    .where(
      and(
        isPublishedTutor,
        tutorIds ? inArray(servicesTable.tutorId, tutorIds) : undefined,
      ),
    )
    .orderBy(asc(tutorsTable.sortOrder), asc(tutorsTable.id));
}

/** One Tutor's Services, and every one of their Classes by start. */
export async function listTutorServicesWithClasses(tutorId: number) {
  const services = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.tutorId, tutorId));
  const classes = services.length
    ? await db
        .select()
        .from(classesTable)
        .where(inArray(classesTable.serviceId, services.map((s) => s.id)))
        .orderBy(asc(classesTable.startsAt), asc(classesTable.id))
    : [];
  return services.map((service) => ({
    service,
    classes: classes.filter((row) => row.serviceId === service.id),
  }));
}

export async function findTutorService(tutorId: number, way: WayToLearn) {
  const [service] = await db
    .select()
    .from(servicesTable)
    .where(and(eq(servicesTable.tutorId, tutorId), eq(servicesTable.way, way)))
    .limit(1);
  return service;
}

/** Create or replace a Tutor's Service for one way to learn. */
export async function saveService(
  tutorId: number,
  way: WayToLearn,
  values: Pick<Service, "note" | "minutes" | "pricePence">,
): Promise<Service> {
  const [service] = await db
    .insert(servicesTable)
    .values({ tutorId, way, ...values })
    .onConflictDoUpdate({
      target: [servicesTable.tutorId, servicesTable.way],
      set: values,
    })
    .returning();
  return service;
}

/** Delete a Service, and with it its Classes. Returns whether one was there. */
export async function deleteService(id: number): Promise<boolean> {
  const [deleted] = await db
    .delete(servicesTable)
    .where(eq(servicesTable.id, id))
    .returning({ id: servicesTable.id });
  return Boolean(deleted);
}

/** A Class with its Service's way to learn and Tutor. */
export async function findClass(id: number) {
  const [row] = await db
    .select({
      class: classesTable,
      way: servicesTable.way,
      tutorId: servicesTable.tutorId,
    })
    .from(classesTable)
    .innerJoin(servicesTable, eq(classesTable.serviceId, servicesTable.id))
    .where(eq(classesTable.id, id))
    .limit(1);
  return row;
}

export async function createClass(
  values: typeof classesTable.$inferInsert,
): Promise<Class> {
  const [row] = await db.insert(classesTable).values(values).returning();
  return row;
}

export async function updateClass(
  id: number,
  values: Partial<typeof classesTable.$inferInsert>,
): Promise<Class> {
  const [row] = await db
    .update(classesTable)
    .set(values)
    .where(eq(classesTable.id, id))
    .returning();
  return row;
}

export async function deleteClass(id: number): Promise<void> {
  await db.delete(classesTable).where(eq(classesTable.id, id));
}
