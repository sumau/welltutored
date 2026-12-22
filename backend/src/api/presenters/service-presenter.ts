import type { ServiceRow, TutorRow } from "../../models";
import { hasEnded, type Intake } from "../../domain/services";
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
export function toListedService(
  row: { service: ServiceRow; tutor: Pick<TutorRow, "name" | "tint" | "subjects"> },
  tutorIntake: Intake,
) {
  return {
    ...toPublicService(row.service),
    subjects: row.service.subject ? [row.service.subject] : row.tutor.subjects,
    tutorName: row.tutor.name,
    tutorSlug: publicTutorSlug(row.tutor.name),
    tutorTint: normalizeTutorTint(row.tutor.tint),
    tutorIntake,
  };
}

/** A Service as the Workspace edits it; `today` is the UK calendar day. */
export function toWorkspaceService(service: ServiceRow, today: string) {
  return {
    ...toPublicService(service),
    ended: hasEnded(service, today),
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
    return a.startsAt.localeCompare(b.startsAt) || a.id - b.id;
  });
}
