export * from "./generated/api";
export * from "./generated/api.schemas";
// The contract has the Python classes' names, which say Public where the
// Workspace has its own version. The site uses the glossary's words.
export type {
  PriceUnit as ServicePriceUnit,
  PublicResource as Resource,
  PublicService as Service,
  PublicTutor as Tutor,
  PublicTutorProfile as TutorProfile,
} from "./generated/api.schemas";
export {
  Intake as ServiceIntake,
  ResourceStatus as WorkspaceResourceStatus,
} from "./generated/api.schemas";
export { setBaseUrl, setAuthTokenGetter } from "./custom-fetch";
export type { AuthTokenGetter } from "./custom-fetch";
