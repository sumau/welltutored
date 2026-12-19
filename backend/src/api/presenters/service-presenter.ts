import type { ServiceRow, TutorRow } from "../../models";
import { hasEnded } from "../../domain/services";
import { toUkLocal } from "../../domain/uk-time";
import { wayOrder } from "../../domain/ways-to-learn";
import { normalizeTutorTint } from "../../domain/tutor-accents";
import { publicTutorSlug } from "../../domain/tutor-slugs";

function serviceFields(service: ServiceRow) {
  return {
    id: service.id,
    way: service.way,
    title: service.title,
    note: service.note,
    description: service.description,
    subject: service.subject,
    level: service.level,
    pricePence: service.pricePence,
    priceUnit: service.priceUnit,
    minutes: service.minutes,
    intake: service.intake,
    maxStudents: service.maxStudents,
    meetings: service.meetings,
    schedule: service.schedule,
  };
}

/** A Service as the public site shows it. */
export function toPublicService(service: ServiceRow) {
  return {
    ...serviceFields(service),
    startsAt: service.startsAt,
    endsAt: service.endsAt,
  };
}

/** A Service on What's on, with the Tutor who offers it. */
export function toListedService(row: {
  service: ServiceRow;
  tutor: Pick<TutorRow, "name" | "tint" | "intake">;
}) {
  return {
    ...toPublicService(row.service),
    tutorName: row.tutor.name,
    tutorSlug: publicTutorSlug(row.tutor.name),
    tutorTint: normalizeTutorTint(row.tutor.tint),
    tutorIntake: row.tutor.intake,
  };
}

/** A Service as the Workspace edits it, with its dates in UK clock time. */
export function toWorkspaceService(service: ServiceRow, now = new Date()) {
  return {
    ...serviceFields(service),
    startsAt: service.startsAt ? toUkLocal(service.startsAt) : null,
    endsAt: service.endsAt ? toUkLocal(service.endsAt) : null,
    ended: hasEnded(service, now),
  };
}

/**
 * Undated Services first, in the site's order of ways to learn, then dated
 * ones by start.
 */
export function inServiceOrder<T extends Pick<ServiceRow, "id" | "way" | "startsAt">>(
  services: T[],
): T[] {
  return [...services].sort((a, b) => {
    if (!a.startsAt || !b.startsAt) {
      if (a.startsAt) return 1;
      if (b.startsAt) return -1;
      return wayOrder(a.way) - wayOrder(b.way) || a.id - b.id;
    }
    return a.startsAt.getTime() - b.startsAt.getTime() || a.id - b.id;
  });
}
