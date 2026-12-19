import { and, asc, desc, eq, gte, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "../core/db";
import { servicesTable, tutorsTable, type InsertService, type ServiceRow } from "../models";

/** When a dated Service ends: its `ends_at`, or its start when it has none. Null when undated. */
const serviceEnd = sql`coalesce(${servicesTable.endsAt}, ${servicesTable.startsAt})`;

const isPublishedTutor = eq(tutorsTable.profileStatus, "published");

/** Undated, or dated and not yet ended. */
function isCurrent(now: Date) {
  return or(isNull(servicesTable.startsAt), gte(serviceEnd, now));
}

/** A Service with the Tutor who offers it. */
const serviceWithTutor = {
  service: servicesTable,
  tutor: {
    id: tutorsTable.id,
    name: tutorsTable.name,
    tint: tutorsTable.tint,
    intake: tutorsTable.intake,
    sortOrder: tutorsTable.sortOrder,
  },
};

function selectPublished() {
  return db
    .select(serviceWithTutor)
    .from(servicesTable)
    .innerJoin(tutorsTable, eq(servicesTable.tutorId, tutorsTable.id));
}

/** Published Tutors' dated Services that haven't ended, soonest start first. */
export function listUpcomingServices(now: Date) {
  return selectPublished()
    .where(and(isPublishedTutor, isNotNull(servicesTable.startsAt), gte(serviceEnd, now)))
    .orderBy(asc(servicesTable.startsAt), asc(servicesTable.id));
}

/** Published Tutors' most recently ended Services, latest first; one Tutor's when given. */
export function listPastServices(now: Date, limit: number, tutorId?: number) {
  return selectPublished()
    .where(
      and(
        isPublishedTutor,
        lt(serviceEnd, now),
        tutorId ? eq(servicesTable.tutorId, tutorId) : undefined,
      ),
    )
    .orderBy(desc(serviceEnd), desc(servicesTable.id))
    .limit(limit);
}

/** One Tutor's current Services, in no set order. */
export function listCurrentTutorServices(tutorId: number, now: Date) {
  return db
    .select()
    .from(servicesTable)
    .where(and(eq(servicesTable.tutorId, tutorId), isCurrent(now)));
}

/** Every published Tutor's current Services, with the Tutor, by Tutor order. */
export function listCurrentPublishedServices(now: Date) {
  return selectPublished()
    .where(and(isPublishedTutor, isCurrent(now)))
    .orderBy(asc(tutorsTable.sortOrder), asc(tutorsTable.id));
}

/** Every one of a Tutor's Services, past included, in no set order. */
export function listTutorServices(tutorId: number) {
  return db.select().from(servicesTable).where(eq(servicesTable.tutorId, tutorId));
}

export async function findService(id: number): Promise<ServiceRow | undefined> {
  const [row] = await db.select().from(servicesTable).where(eq(servicesTable.id, id)).limit(1);
  return row;
}

export async function createService(values: InsertService): Promise<ServiceRow> {
  const [row] = await db.insert(servicesTable).values(values).returning();
  return row;
}

export async function updateService(
  id: number,
  values: Partial<InsertService>,
): Promise<ServiceRow> {
  const [row] = await db
    .update(servicesTable)
    .set(values)
    .where(eq(servicesTable.id, id))
    .returning();
  return row;
}

export async function deleteService(id: number): Promise<void> {
  await db.delete(servicesTable).where(eq(servicesTable.id, id));
}
