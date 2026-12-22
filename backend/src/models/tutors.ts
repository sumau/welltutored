import {
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

/** The Intake of a Service. A Tutor's own is worked out from hers, not stored. */
export const tutorIntake = pgEnum("tutor_intake", [
  "accepting",
  "limited",
  "full",
]);

export const tutorProfileStatus = pgEnum("tutor_profile_status", [
  "draft",
  "published",
  "archived",
]);

export type TeachingPoint = {
  title: string;
  body: string;
};

export const tutorsTable = pgTable("tutors", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  profileStatus: tutorProfileStatus("profile_status")
    .notNull()
    .default("published"),
  name: text("name").notNull(),
  firstName: text("first_name").notNull().default(""),
  lastName: text("last_name").notNull().default(""),
  initials: text("initials").notNull(),
  // The old free text, kept until its column is dropped (#218). Nothing reads it.
  subject: text("subject"),
  /** Names from `domain/subjects.ts`, main subject first. */
  subjects: jsonb("subjects").$type<string[]>().notNull().default([]),
  profileSummary: text("profile_summary").notNull().default(""),
  university: text("university").notNull(),
  qualification: text("qualification").notNull(),
  experience: text("experience").notNull().default(""),
  education: text("education").notNull().default(""),
  teachingIntro: text("teaching_intro").notNull().default(""),
  teachingPoints: jsonb("teaching_points")
    .$type<TeachingPoint[]>()
    .notNull()
    .default([]),
  availability: text("availability").notNull().default(""),
  tint: text("tint").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
}, (table) => ({
  tintUnique: uniqueIndex("tutors_tint_unique").on(table.tint),
}));

export const insertTutorSchema = createInsertSchema(tutorsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertTutor = z.infer<typeof insertTutorSchema>;
export type TutorRow = typeof tutorsTable.$inferSelect;