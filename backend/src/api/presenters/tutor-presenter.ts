import type { Intake } from "../../domain/services";
import type { tutorsTable } from "../../models";
import { truncateAtWordBoundary } from "../../domain/text";
import { tutorNameFields } from "../../domain/tutor-names";
import { publicTutorSlug } from "../../domain/tutor-slugs";
import { normalizeTutorTint } from "../../domain/tutor-accents";

export function toTutorResponse(
  tutor: typeof tutorsTable.$inferSelect,
  intake: Intake,
  resources: unknown[] = [],
  slug = publicTutorSlug(tutor.name),
) {
  return {
    ...tutor,
    ...tutorNameFields(tutor),
    intake,
    tint: normalizeTutorTint(tutor.tint),
    teachingIntro: truncateAtWordBoundary(tutor.teachingIntro, 200),
    slug,
    resources,
  };
}
