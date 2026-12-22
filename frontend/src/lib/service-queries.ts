import {
  getGetWorkspaceSessionQueryKey,
  getListWorkspaceServicesQueryKey,
} from "@/client";
import type { QueryClient } from "@tanstack/react-query";
import { invalidatePublicTutorQueries } from "@/lib/public-tutor-query";

/**
 * After a Service is saved or deleted: refetch the Tutor's list, and what
 * carries her Intake, which comes from her Services.
 */
export function invalidateServiceQueries(
  queryClient: QueryClient,
  tutorSlug: string | undefined,
) {
  void queryClient.invalidateQueries({ queryKey: getListWorkspaceServicesQueryKey() });
  void queryClient.invalidateQueries({ queryKey: getGetWorkspaceSessionQueryKey() });
  invalidatePublicTutorQueries(queryClient, tutorSlug);
}
