import { Link } from "wouter";
import {
  getListWorkspaceAccountsQueryKey,
  getListWorkspaceTutorsQueryKey,
  getGetWorkspaceSessionQueryKey,
  useArchiveWorkspaceTutor,
  useGetWorkspaceSession,
  useListWorkspaceAccounts,
  useListWorkspaceTutors,
  useRestoreWorkspaceTutor,
  useUpdateWorkspaceAccount,
} from "@/client";
import { useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ExternalLink,
  Plus,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TutorFormDialog } from "@/components/workspace/TutorFormDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { subjectsLine } from "@/lib/subjects";
import { invalidatePublicTutorQueries } from "@/lib/public-tutor-query";

export default function WorkspaceTutorProfiles() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { data: session, isLoading: isLoadingSession } = useGetWorkspaceSession();
  const {
    data: tutors,
    isLoading: isLoadingTutors,
    isError: tutorsError,
  } = useListWorkspaceTutors({
    query: {
      enabled: session?.role === "owner",
    },
  });
  const { data: accounts, isLoading: isLoadingAccounts } =
    useListWorkspaceAccounts({
      query: {
        enabled: session?.role === "owner",
      },
    });
  const archiveTutor = useArchiveWorkspaceTutor();
  const restoreTutor = useRestoreWorkspaceTutor();
  const updateAccount = useUpdateWorkspaceAccount();
  const queryClient = useQueryClient();

  const isLoading =
    isLoadingSession || isLoadingTutors || isLoadingAccounts;
  const isOwner = session?.role === "owner";

  const handleCreated = () => {
    queryClient.invalidateQueries({
      queryKey: getListWorkspaceTutorsQueryKey(),
    });
    queryClient.invalidateQueries({
      queryKey: getListWorkspaceAccountsQueryKey(),
    });
  };

  const invalidateTutorLists = () => {
    queryClient.invalidateQueries({
      queryKey: getListWorkspaceTutorsQueryKey(),
    });
    queryClient.invalidateQueries({
      queryKey: getListWorkspaceAccountsQueryKey(),
    });
  };

  const handleArchive = (id: number, slug: string) => {
    archiveTutor.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success("Tutor profile archived");
          invalidateTutorLists();
          invalidatePublicTutorQueries(queryClient, slug);
        },
        onError: () => {
          toast.error("Failed to archive tutor profile");
        },
      },
    );
  };

  const handleRestore = (id: number, slug: string) => {
    restoreTutor.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success("Tutor profile restored as a draft");
          invalidateTutorLists();
          invalidatePublicTutorQueries(queryClient, slug);
        },
        onError: () => {
          toast.error("Failed to restore tutor profile");
        },
      },
    );
  };

  const isLifecyclePending =
    archiveTutor.isPending || restoreTutor.isPending;

  const handleAccountChange = (tutorId: number, accountId: string) => {
    const nextAccountId = accountId === "none" ? null : Number(accountId);
    const currentAccount = accounts?.find((item) => item.tutorId === tutorId);
    const targetAccount = accounts?.find((item) => item.id === nextAccountId);
    if (nextAccountId != null && (!targetAccount || targetAccount.role === "pending")) {
      toast.error("Choose an approved account.");
      return;
    }
    const accountToUpdate = targetAccount ?? currentAccount;
    if (!accountToUpdate) return;

    updateAccount.mutate(
      {
        id: accountToUpdate.id,
        data: {
          role: accountToUpdate.role,
          tutorId: nextAccountId == null ? null : tutorId,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            nextAccountId == null
              ? "Workspace account unlinked"
              : "Workspace account assigned",
          );
          invalidateTutorLists();
          queryClient.invalidateQueries({
            queryKey: getGetWorkspaceSessionQueryKey(),
          });
        },
        onError: () => {
          toast.error("Failed to update the workspace account");
        },
      },
    );
  };

  if (!isLoading && !isOwner) {
    return (
      <div className="mx-auto flex min-h-[50vh] w-full max-w-xl flex-col items-center justify-center p-6 text-center md:p-12">
        <h1 className="mb-3 text-3xl">Owner access required</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Tutor profiles can only be managed by the agency owner.
        </p>
        <Button variant="outline" asChild>
          <Link href="/workspace">Back to overview</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl p-6 md:p-12">
      <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="mb-2 text-3xl text-foreground">
            Tutor profiles
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage tutor profiles separately from Workspace access. Published
            profiles appear on the public site; drafts and archived profiles
            stay private.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          data-testid="button-create-tutor-profile"
        >
          <Plus />
          Create profile
        </Button>
      </div>

      <section aria-label="Tutor profile records">
        <div className="mb-3 flex justify-end">
          {!isLoading && tutors && (
            <span className="text-xs text-muted-foreground">
              {tutors.length} {tutors.length === 1 ? "profile" : "profiles"}
            </span>
          )}
        </div>

        {tutorsError ? (
          <div className="rounded-[10px] border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive">
            We could not load the tutor profiles. Try refreshing the page.
          </div>
        ) : (
          <Card className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-[260px]">
                    Tutor
                  </TableHead>
                  <TableHead>
                    Profile status
                  </TableHead>
                   <TableHead>
                     View
                   </TableHead>
                  <TableHead>
                    Workspace account
                  </TableHead>
                  <TableHead className="text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  [1, 2, 3].map((row) => (
                    <TableRow key={row}>
                      <TableCell>
                        <Skeleton className="mb-1 h-4 w-36" />
                        <Skeleton className="h-3 w-24" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-6 w-20" />
                      </TableCell>
                       <TableCell>
                         <Skeleton className="h-8 w-16" />
                       </TableCell>
                      <TableCell>
                        <Skeleton className="mb-1 h-4 w-32" />
                        <Skeleton className="h-3 w-44" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="ml-auto h-8 w-24" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : tutors && tutors.length > 0 ? (
                  tutors.map((tutor) => {
                    const account = accounts?.find(
                      (item) => item.tutorId === tutor.id,
                    );

                    return (
                      <TableRow key={tutor.id}>
                        <TableCell>
                          <div
                            className="font-medium"
                            data-testid={`text-tutor-profile-${tutor.id}`}
                          >
                            {tutor.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {subjectsLine(tutor.subjects) || "Subject not added"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              tutor.profileStatus === "published"
                                ? "secondary"
                                : tutor.profileStatus === "archived"
                                  ? "destructive"
                                : "outline"
                            }
                            data-testid={`status-tutor-profile-${tutor.id}`}
                          >
                            {tutor.profileStatus === "published"
                              ? "Published"
                              : tutor.profileStatus === "archived"
                                ? "Archived"
                              : "Draft"}
                          </Badge>
                        </TableCell>
                         <TableCell>
                           {tutor.profileStatus === "published" ? (
                             <Button variant="ghost" size="icon" asChild>
                               <a
                                 href={`/tutors/${tutor.slug}`}
                                 target="_blank"
                                 rel="noreferrer"
                                 aria-label={`View ${tutor.name}'s public profile`}
                                 title="View public profile"
                                 data-testid={`link-view-tutor-profile-${tutor.id}`}
                               >
                                 <ExternalLink />
                                 <span className="sr-only">View public profile</span>
                               </a>
                             </Button>
                           ) : (
                             <span className="text-xs text-muted-foreground">
                               Not public
                             </span>
                           )}
                         </TableCell>
                         <TableCell>
                           <div className="flex flex-col items-start gap-2">
                             <Select
                               value={account ? String(account.id) : "none"}
                               onValueChange={(value) =>
                                 handleAccountChange(tutor.id, value)
                               }
                               disabled={updateAccount.isPending}
                             >
                               <SelectTrigger
                                 className="h-8 w-[260px]"
                                 aria-label={`Workspace account for ${tutor.name}`}
                                 data-testid={`select-tutor-account-${tutor.id}`}
                               >
                                 <SelectValue placeholder="Assign account" />
                               </SelectTrigger>
                               <SelectContent>
                                 <SelectItem
                                   value="none"
                                   className="italic text-muted-foreground"
                                 >
                                   No account linked
                                 </SelectItem>
                                 {accounts
                                   ?.filter(
                                     (item) =>
                                       item.role !== "pending" &&
                                       (item.tutorId == null ||
                                         item.tutorId === tutor.id),
                                   )
                                   .map((item) => (
                                     <SelectItem
                                       key={item.id}
                                       value={String(item.id)}
                                     >
                                       {item.displayName} · {item.email}
                                     </SelectItem>
                                   ))}
                               </SelectContent>
                             </Select>
                             {account && (
                               <div className="text-xs text-muted-foreground">
                                 {account.email}
                               </div>
                             )}
                           </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  type="button"
                                  variant={tutor.profileStatus === "archived" ? "ghost" : "ghostDestructive"}
                                  size="sm"
                                  disabled={isLifecyclePending}
                                  data-testid={`${tutor.profileStatus === "archived" ? "button-restore" : "button-archive"}-tutor-profile-${tutor.id}`}
                                >
                                  {tutor.profileStatus === "archived" ? (
                                    <RotateCcw />
                                  ) : (
                                    <Archive />
                                  )}
                                  {tutor.profileStatus === "archived"
                                    ? "Restore"
                                    : "Archive"}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    {tutor.profileStatus === "archived"
                                      ? `Restore ${tutor.name}'s profile?`
                                      : `Archive ${tutor.name}'s profile?`}
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    {tutor.profileStatus === "archived"
                                      ? "This restores the profile as Not published. Its details and resources are kept, but it will stay private until the profile is published again."
                                      : "This hides the profile from the public site and keeps its resources, enquiries, and Workspace account intact. You can restore it later as a draft."}
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>
                                    Cancel
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    variant={tutor.profileStatus === "archived" ? "default" : "destructive"}
                                    onClick={() =>
                                      tutor.profileStatus === "archived"
                                        ? handleRestore(tutor.id, tutor.slug)
                                        : handleArchive(tutor.id, tutor.slug)
                                    }
                                    disabled={isLifecyclePending}
                                    data-testid={`${tutor.profileStatus === "archived" ? "button-confirm-restore" : "button-confirm-archive"}-tutor-profile-${tutor.id}`}
                                  >
                                    {tutor.profileStatus === "archived"
                                      ? "Restore as draft"
                                      : "Archive profile"}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-28 text-center text-sm text-muted-foreground"
                    >
                      No tutor profiles yet. Create a draft profile to get started.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        )}
      </section>

      <TutorFormDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCreated={handleCreated}
      />
    </div>
  );
}