import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { servicesTable } from "./services";
import { tutorIntake } from "./tutors";

/** One dated run of a dated way to learn, on one topic. */
export const classesTable = pgTable("classes", {
  id: serial("id").primaryKey(),
  serviceId: integer("service_id")
    .notNull()
    .references(() => servicesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  subject: text("subject").notNull(),
  level: text("level").notNull(),
  minutes: integer("minutes").notNull(),
  pricePence: integer("price_pence"),
  meetings: integer("meetings").notNull().default(1),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  places: tutorIntake("places").notNull().default("accepting"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type ClassRow = typeof classesTable.$inferSelect;
