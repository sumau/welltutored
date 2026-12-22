import type { Intake } from "./services";

export function canReceivePublicEnquiries(tutorIntake: Intake) {
  return tutorIntake !== "full";
}
