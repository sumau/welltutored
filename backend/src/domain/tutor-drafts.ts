import type { TutorProfileDraftRow, TutorRow } from "../models";

/** The profile fields a Workspace edit writes, to a draft or to the published row. */
export type TutorProfileValues = Omit<
  TutorProfileDraftRow,
  "id" | "tutorId" | "createdAt" | "updatedAt"
>;

/** The tutor as the Workspace edits it: the private draft over the published profile. */
export function applyTutorDraft(
  tutor: TutorRow,
  draft: TutorProfileDraftRow | undefined,
): TutorRow {
  if (!draft) return tutor;
  // The draft's own columns stay behind; the rest are the profile fields.
  const { id, tutorId, createdAt, updatedAt, ...profile } = draft;
  return {
    ...tutor,
    ...profile,
    profileStatus: tutor.profileStatus === "archived" ? "archived" : "draft",
  };
}
