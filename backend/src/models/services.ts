import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { WAYS_TO_LEARN } from "../domain/ways-to-learn";
import { tutorIntake, tutorsTable } from "./tutors";

export const wayToLearn = pgEnum("way_to_learn", WAYS_TO_LEARN);

export const servicePriceUnit = pgEnum("service_price_unit", ["per-lesson", "total"]);

/**
 * One offer by a Tutor. Every field but `way` and `intake` is optional. It is
 * dated if and only if it has a start: start only is a one-off, start and end
 * a run. Starts and ends are UK calendar days, `YYYY-MM-DD`, with no time. `pricePence` 0 is free; null asks about price.
 */
export const servicesTable = pgTable(
  "services",
  {
    id: serial("id").primaryKey(),
    tutorId: integer("tutor_id")
      .notNull()
      .references(() => tutorsTable.id, { onDelete: "cascade" }),
    way: wayToLearn("way").notNull(),
    title: text("title"),
    note: text("note"),
    description: text("description"),
    /** A name from `domain/subjects.ts`. Null means all its Tutor's subjects. */
    subject: text("subject"),
    level: text("level"),
    pricePence: integer("price_pence"),
    priceUnit: servicePriceUnit("price_unit"),
    minutes: integer("minutes"),
    intake: tutorIntake("intake").notNull().default("accepting"),
    maxStudents: integer("max_students"),
    startsAt: date("starts_at", { mode: "string" }),
    endsAt: date("ends_at", { mode: "string" }),
    meetings: integer("meetings"),
    schedule: text("schedule"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("services_tutor_id_idx").on(table.tutorId),
    check("services_note_length", sql`char_length(${table.note}) <= 140`),
    check("services_price_unit_needs_price", sql`${table.priceUnit} is null or ${table.pricePence} is not null`),
    check("services_price_not_negative", sql`${table.pricePence} >= 0`),
    check("services_minutes_positive", sql`${table.minutes} >= 1`),
    check("services_max_students_positive", sql`${table.maxStudents} >= 1`),
    check("services_meetings_positive", sql`${table.meetings} >= 1`),
    check("services_end_needs_start", sql`${table.endsAt} is null or (${table.startsAt} is not null and ${table.endsAt} >= ${table.startsAt})`),
  ],
);

export type ServiceRow = typeof servicesTable.$inferSelect;
export type InsertService = typeof servicesTable.$inferInsert;
