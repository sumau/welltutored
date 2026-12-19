import {
  isBlankTeachingPoint,
  isCompleteTeachingPoint,
  MAX_TEACHING_POINTS,
} from "./teaching-points";
import { APPROVED_TUTOR_ACCENTS } from "./tutor-accents";

export function isPublishableResource(resource: {
  title: string;
  subject: string;
  level: string;
  type: string;
  excerpt: string;
  body: string;
  sections: Array<{ id: string; heading: string; body: string }>;
}) {
  return (
    resource.title.trim().length >= 3 &&
    resource.subject.trim().length >= 1 &&
    resource.level.trim().length >= 1 &&
    ["Study note", "Guide", "Essay", "Revision notes"].includes(resource.type) &&
    resource.excerpt.trim().length >= 10 &&
    resource.body.trim().length >= 20 &&
    resource.sections.every(
      (section) =>
        section.id.trim().length >= 1 &&
        section.heading.trim().length >= 2 &&
        section.body.trim().length >= 10,
    )
  );
}

export function isPublishableProfile(profile: {
  firstName: string;
  lastName: string;
  initials: string;
  subject: string;
  profileSummary: string;
  university: string;
  qualification: string;
  bio: string;
  experience: string;
  education: string;
  teachingIntro: string;
  teachingPoints: Array<{ title: string; body: string }>;
  rate: number;
  availability: string;
  intake: string;
  tint: string;
}) {
  return (
    profile.firstName.trim().length >= 1 &&
    profile.lastName.trim().length >= 1 &&
    profile.initials.trim().length >= 1 &&
    profile.initials.trim().length <= 4 &&
    profile.subject.trim().length >= 2 &&
    profile.profileSummary.trim().length <= 200 &&
    profile.university.trim().length >= 2 &&
    profile.qualification.trim().length >= 2 &&
    profile.bio.trim().length >= 20 &&
    profile.teachingIntro.trim().length >= 20 &&
    profile.teachingIntro.trim().length <= 200 &&
    profile.teachingPoints.length <= MAX_TEACHING_POINTS &&
    profile.teachingPoints.every(
      (point) => isBlankTeachingPoint(point) || isCompleteTeachingPoint(point),
    ) &&
    profile.rate >= 0 &&
    profile.experience.trim().length <= 4000 &&
    profile.education.trim().length <= 4000 &&
    profile.availability.trim().length <= 120 &&
    ["accepting", "limited", "full"].includes(profile.intake) &&
    APPROVED_TUTOR_ACCENTS.includes(
      profile.tint as (typeof APPROVED_TUTOR_ACCENTS)[number],
    )
  );
}