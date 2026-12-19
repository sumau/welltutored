import type { Class, Service } from "../../crud/classes";
import type { TutorRow } from "../../models";
import { WAYS_TO_LEARN, type WayToLearn } from "../../domain/ways-to-learn";
import { toUkLocal } from "../../domain/uk-time";
import { normalizeTutorTint } from "../../domain/tutor-accents";
import { publicTutorSlug } from "../../domain/tutor-slugs";

/** A Class as the public site shows it, with the Tutor who runs it. */
export function toPublicClass(row: {
  class: Class;
  way: WayToLearn;
  tutor: Pick<TutorRow, "name" | "tint" | "intake">;
}) {
  const item = row.class;
  return {
    id: item.id,
    way: row.way,
    title: item.title,
    description: item.description,
    subject: item.subject,
    level: item.level,
    minutes: item.minutes,
    meetings: item.meetings,
    pricePence: item.pricePence,
    startsAt: item.startsAt,
    endsAt: item.endsAt,
    places: item.places,
    tutorName: row.tutor.name,
    tutorSlug: publicTutorSlug(row.tutor.name),
    tutorTint: normalizeTutorTint(row.tutor.tint),
    tutorIntake: row.tutor.intake,
  };
}

export function toPublicService(service: Service) {
  return {
    way: service.way,
    note: service.note,
    minutes: service.minutes,
    pricePence: service.pricePence,
  };
}

/** A Class as the Workspace edits it, with its times in UK clock time. */
export function toWorkspaceClass(item: Class, way: WayToLearn) {
  return {
    id: item.id,
    way,
    title: item.title,
    description: item.description,
    subject: item.subject,
    level: item.level,
    minutes: item.minutes,
    meetings: item.meetings,
    pricePence: item.pricePence,
    startsAt: toUkLocal(item.startsAt),
    endsAt: item.endsAt ? toUkLocal(item.endsAt) : null,
    places: item.places,
  };
}

export function toWorkspaceService(service: Service, classes: Class[]) {
  return {
    ...toPublicService(service),
    id: service.id,
    classes: classes.map((item) => toWorkspaceClass(item, service.way)),
  };
}

/** Services in the site's order of ways to learn. */
export function byWayOrder<T extends { way: WayToLearn }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => WAYS_TO_LEARN.indexOf(a.way) - WAYS_TO_LEARN.indexOf(b.way),
  );
}
