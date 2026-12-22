import type { Intake } from "../../domain/services";
import type { TutorRow } from "../../models";
import { completeTeachingPoints } from "../../domain/teaching-points";
import { truncateAtWordBoundary } from "../../domain/text";
import { tutorNameFields } from "../../domain/tutor-names";
import { publicTutorSlug } from "../../domain/tutor-slugs";
import { normalizeTutorTint } from "../../domain/tutor-accents";

/**
 * A Tutor as the public site shows her. Each field is named, so a private
 * column can't reach the site by accident.
 */
export function toPublicTutor(tutor: TutorRow, intake: Intake, resources: unknown[]) {
  return {
    id: tutor.id,
    slug: publicTutorSlug(tutor.name),
    ...tutorNameFields(tutor),
    initials: tutor.initials,
    subjects: tutor.subjects,
    profileSummary: tutor.profileSummary,
    university: tutor.university,
    qualification: tutor.qualification,
    experience: tutor.experience,
    education: tutor.education,
    teachingIntro: truncateAtWordBoundary(tutor.teachingIntro, 200),
    teachingPoints: completeTeachingPoints(tutor.teachingPoints),
    availability: tutor.availability,
    intake,
    tint: normalizeTutorTint(tutor.tint),
    resources,
  };
}

/**
 * A Tutor as the Workspace edits her, half-written teaching points included.
 * Pass `slug` when her draft name differs from her published one.
 */
export function toTutorResponse(
  tutor: TutorRow,
  intake: Intake,
  resources: unknown[] = [],
  slug = publicTutorSlug(tutor.name),
) {
  return {
    ...toPublicTutor(tutor, intake, resources),
    slug,
    teachingPoints: tutor.teachingPoints,
    profileStatus: tutor.profileStatus,
  };
}
