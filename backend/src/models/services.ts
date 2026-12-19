import {
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { WAYS_TO_LEARN } from "../domain/ways-to-learn";
import { tutorsTable } from "./tutors";

export const wayToLearn = pgEnum("way_to_learn", WAYS_TO_LEARN);

/**
 * A Tutor offering a way to learn: at most one per way. `minutes` and
 * `pricePence` (null: free) are used only for ways arranged by Enquiry.
 */
export const servicesTable = pgTable(
  "services",
  {
    id: serial("id").primaryKey(),
    tutorId: integer("tutor_id")
      .notNull()
      .references(() => tutorsTable.id, { onDelete: "cascade" }),
    way: wayToLearn("way").notNull(),
    note: text("note").notNull().default(""),
    minutes: integer("minutes"),
    pricePence: integer("price_pence"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [unique("services_tutor_way_unique").on(table.tutorId, table.way)],
);

export type ServiceRow = typeof servicesTable.$inferSelect;
