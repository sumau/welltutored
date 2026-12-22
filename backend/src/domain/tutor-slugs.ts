import { wordSlug } from "./text";

export function tutorSlugBase(name: string) {
  return wordSlug(name) || "tutor";
}

export function publicTutorSlug(name: string) {
  return tutorSlugBase(name);
}