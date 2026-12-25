import { useEffect, useRef, useState } from "react";
import {
  type WorkspaceSession,
  useGetWorkspaceSession,
  useUpdateWorkspaceProfile,
  useDiscardWorkspaceProfileDraft,
  getGetWorkspaceSessionQueryKey,
  useGetTutor,
  TutorAccent,
  type WorkspaceTutor,
} from "@/client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertCircle, Check, Loader2, ExternalLink } from "lucide-react";
import { tutorAccentLabels } from "@/lib/tutor-accents";
import { MAX_TUTOR_SUBJECTS } from "@/lib/subjects";
import { cn } from "@/lib/utils";
import { SubjectPicker } from "@/components/workspace/SubjectPicker";
import { invalidatePublicTutorQueries } from "@/lib/public-tutor-query";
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

// Teaching points are optional, but each is either blank or complete.
const teachingPointSchema = z
  .object({ title: z.string(), body: z.string() })
  .superRefine((point, ctx) => {
    if (!point.title.trim() && !point.body.trim()) return;
    if (point.title.trim().length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["title"],
        message: "Give this point a title, or clear it",
      });
    }
    if (point.body.trim().length < 10) {
      ctx.addIssue({
        code: "custom",
        path: ["body"],
        message: "Describe this point in at least 10 characters, or clear it",
      });
    }
  });

const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  subjects: z.array(z.string()).min(1, "Choose at least one subject").max(MAX_TUTOR_SUBJECTS),
  profileSummary: z.string().max(200, "Profile summary must be 200 characters or fewer"),
  university: z.string().min(2, "University is required"),
  qualification: z.string().min(2, "Qualification is required"),
  experience: z.string().max(4000, "Experience must be 4,000 characters or fewer"),
  education: z.string().max(4000, "Education must be 4,000 characters or fewer"),
  teachingIntro: z
    .string()
    .min(20, "Teaching introduction should be at least 20 characters")
    .max(200, "Teaching approach must be 200 characters or fewer"),
  teachingPoints: z.array(teachingPointSchema).max(3),
  availability: z.string().max(120, "Availability must be 120 characters or fewer"),
  tint: z.enum(TutorAccent),
});
type ProfileFormValues = z.infer<typeof profileSchema>;

const cvFields = [
  {
    name: "experience",
    label: "Experience",
    description:
      "Optional. Jobs, volunteering, tutoring and career breaks. Leave blank to hide it.",
    placeholder: "e.g. Sep 2018 – Mar 2024 | Scientific Investigator, GSK",
  },
  {
    name: "education",
    label: "Education",
    description: "Optional. Your full educational history. Leave blank to hide it.",
    placeholder: "e.g. Oct 2010 – Jan 2015 | PhD Immunology, Imperial College London",
  },
] as const;

// The form's values for a tutor, or a blank form before hers have loaded.
function profileFormValues(tutor?: WorkspaceTutor): ProfileFormValues {
  return {
    firstName: tutor?.firstName ?? "",
    lastName: tutor?.lastName ?? "",
    subjects: tutor?.subjects ?? [],
    profileSummary: tutor?.profileSummary ?? "",
    university: tutor?.university ?? "",
    qualification: tutor?.qualification ?? "",
    experience: tutor?.experience ?? "",
    education: tutor?.education ?? "",
    teachingIntro: tutor?.teachingIntro ?? "",
    teachingPoints: [
      ...(tutor?.teachingPoints ?? []),
      ...Array.from({ length: 3 }, () => ({ title: "", body: "" })),
    ].slice(0, 3),
    availability: tutor?.availability ?? "",
    tint: tutor?.tint ?? "#8EA8CE",
  };
}

export default function WorkspaceProfile() {
  const { data: session, isLoading: isSessionLoading } = useGetWorkspaceSession();
  const updateProfile = useUpdateWorkspaceProfile();
  const discardDraft = useDiscardWorkspaceProfileDraft();
  const queryClient = useQueryClient();
  const [saveFeedback, setSaveFeedback] = useState<"saved" | "error" | null>(null);
  const [saveMessage, setSaveMessage] = useState("");
  const [publishValidationMessage, setPublishValidationMessage] = useState<string | null>(null);
  const saveFeedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTarget = useRef<"draft" | "published" | null>(null);

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: profileFormValues(),
  });

  const isInitialized = useRef(false);

  useEffect(() => {
    if (!form.formState.isDirty || saveFeedback !== "saved") return;
    setSaveFeedback(null);
    setSaveMessage("");
  }, [form.formState.isDirty, saveFeedback]);

  useEffect(() => {
    return () => {
      if (saveFeedbackTimer.current) {
        clearTimeout(saveFeedbackTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (session?.tutor && !isInitialized.current) {
      isInitialized.current = true;
      form.reset(profileFormValues(session.tutor));
    }
  }, [session, form]);

  const { data: publicProfile, isLoading: isPublicProfileLoading } = useGetTutor(
    session?.tutor?.slug || "",
    {
      query: {
        enabled: !!session?.tutor?.slug && session.tutor.profileStatus === "draft",
        retry: false,
      },
    },
  );

  const onSubmit = (data: ProfileFormValues, statusOverride: "draft" | "published") => {
    setSaveFeedback(null);
    setSaveMessage("");
    updateProfile.mutate(
      {
        data: {
          ...data,
          status: statusOverride,
        },
      },
      {
        onSuccess: (updatedTutor) => {
          const message =
            statusOverride === "published"
              ? "Profile published just now."
              : "Profile draft saved successfully.";
          toast.success(message);
          queryClient.setQueryData<WorkspaceSession>(getGetWorkspaceSessionQueryKey(), (old) =>
            old ? { ...old, tutor: updatedTutor } : old,
          );
          if (statusOverride === "published") {
            invalidatePublicTutorQueries(queryClient, [session?.tutor?.slug, updatedTutor.slug]);
          }
          form.reset(form.getValues());
          setSaveFeedback("saved");
          setSaveMessage(message);
          if (saveFeedbackTimer.current) {
            clearTimeout(saveFeedbackTimer.current);
          }
          saveFeedbackTimer.current = setTimeout(() => {
            setSaveFeedback(null);
            setSaveMessage("");
          }, 4000);
        },
        onError: (error) => {
          const responseData = (
            error as {
              data?: {
                error?: unknown;
                details?: Array<{ path?: unknown; message?: unknown }>;
              };
            }
          ).data;
          const validationDetails = responseData?.details
            ?.map((detail) =>
              [detail.path, detail.message]
                .filter((value): value is string => typeof value === "string")
                .join(": "),
            )
            .filter(Boolean)
            .join(" ");
          const message =
            validationDetails ||
            (typeof responseData?.error === "string"
              ? responseData.error
              : "Failed to save profile. Please check your inputs.");
          toast.error(message);
          setSaveFeedback("error");
          setSaveMessage(message);
        },
      },
    );
  };

  const saveDraft = () => {
    saveTarget.current = "draft";
    setPublishValidationMessage(null);
    form.clearErrors();
    onSubmit(form.getValues(), "draft");
  };

  const publishProfile = () => {
    saveTarget.current = "published";
    const values = form.getValues();
    const result = profileSchema.safeParse(values);
    if (!result.success) {
      form.clearErrors();
      const labels: Record<string, string> = {
        firstName: "a first name",
        lastName: "a last name",
        subjects: "a subject",
        university: "a university",
        qualification: "a qualification",
        teachingIntro: "a teaching approach of at least 20 characters",
      };
      const missingFields = Array.from(
        new Set(
          result.error.issues.map((issue) => {
            const path = issue.path.join(".");
            const pointMatch = path.match(/^teachingPoints\.(\d+)\./);
            return pointMatch
              ? `complete content for teaching principle ${Number(pointMatch[1]) + 1}`
              : (labels[path] ?? issue.message);
          }),
        ),
      );
      for (const issue of result.error.issues) {
        const path = issue.path.join(".");
        if (path) {
          form.setError(path as keyof ProfileFormValues, {
            type: "manual",
            message: issue.message,
          });
        }
      }
      const message = `Add ${missingFields.join(", ")} before publishing.`;
      setPublishValidationMessage(message);
      toast.error("Complete the profile before publishing", {
        description: message,
      });
      const firstInvalidField = result.error.issues[0]?.path.join(".");
      if (firstInvalidField) {
        window.requestAnimationFrame(() => {
          form.setFocus(firstInvalidField as keyof ProfileFormValues);
        });
      }
      return;
    }

    form.clearErrors();
    setPublishValidationMessage(null);
    onSubmit(result.data, "published");
  };

  const discardSavedDraft = () => {
    discardDraft.mutate(undefined, {
      onSuccess: (publishedTutor) => {
        queryClient.setQueryData<WorkspaceSession>(getGetWorkspaceSessionQueryKey(), (old) =>
          old ? { ...old, tutor: publishedTutor } : old,
        );
        invalidatePublicTutorQueries(queryClient, publishedTutor.slug);
        form.reset(profileFormValues(publishedTutor));
        setSaveFeedback(null);
        setSaveMessage("");
        setPublishValidationMessage(null);
        toast.success("Draft discarded", {
          description: "The editor has been restored to your published profile.",
        });
      },
      onError: () => {
        toast.error("Could not discard the draft. Please try again.");
      },
    });
  };

  const isDraft = session?.tutor?.profileStatus === "draft";
  const isPublished = session?.tutor?.profileStatus === "published";
  const isArchived = session?.tutor?.profileStatus === "archived";
  const hasUnsavedChanges = form.formState.isDirty;
  const hasPublicProfile = isPublished || !!publicProfile;
  const isDeterminingPublicStatus = isDraft && isPublicProfileLoading;

  if (isSessionLoading || isDeterminingPublicStatus) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="animate-spin text-muted-foreground w-6 h-6" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto w-full p-6 md:p-12">
      <div className="mb-10 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl text-foreground">Your Profile</h1>
          <p className="text-muted-foreground text-sm">
            Manage your public presence and how you appear to prospective students.
          </p>
        </div>

        {session?.tutor && (
          <div
            className={cn(
              "flex flex-col gap-5 rounded-[10px] border p-5 transition-colors duration-300 md:p-6",
              isArchived ? "bg-destructive/5 border-destructive/20" : "bg-card border-border",
            )}
          >
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className={cn(
                    "flex h-2 w-2 rounded-full",
                    isPublished && !hasUnsavedChanges
                      ? "bg-emerald-600"
                      : isDraft && !hasPublicProfile
                        ? "bg-muted-foreground"
                        : isArchived
                          ? "bg-destructive"
                          : "bg-primary",
                  )}
                />
                <h2 className="text-sm font-semibold">
                  {hasUnsavedChanges && "Unsaved Changes"}
                  {!hasUnsavedChanges && isPublished && "Profile is Live"}
                  {!hasUnsavedChanges && isDraft && hasPublicProfile && "Editing Private Draft"}
                  {!hasUnsavedChanges && isDraft && !hasPublicProfile && "Unpublished Draft"}
                  {!hasUnsavedChanges && isArchived && "Profile Archived"}
                </h2>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed max-w-2xl">
                {hasUnsavedChanges &&
                  hasPublicProfile &&
                  "These changes have not been saved. Save them privately as a draft, or publish them to update your live profile."}
                {hasUnsavedChanges &&
                  !hasPublicProfile &&
                  "These changes have not been saved. Save your draft to continue later, or publish when the profile is complete."}
                {!hasUnsavedChanges &&
                  isPublished &&
                  "Your profile is visible to students. Any new changes you make here will remain private until you publish them."}
                {!hasUnsavedChanges &&
                  isDraft &&
                  hasPublicProfile &&
                  "Your last published profile is still live and visible to students. This saved draft is private."}
                {!hasUnsavedChanges &&
                  isDraft &&
                  !hasPublicProfile &&
                  "Your profile is currently private. Complete your details and publish to become visible to students."}
                {!hasUnsavedChanges &&
                  isArchived &&
                  "This profile is archived and hidden from students. Ask the agency owner to restore it before making changes."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-current/10 pt-5 md:justify-end">
              {hasPublicProfile && (
                <Button variant="ghost" asChild>
                  <a
                    href={`/tutors/${session.tutor.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View Live
                    <ExternalLink />
                  </a>
                </Button>
              )}

              {isDraft && hasPublicProfile && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="ghostDestructive"
                      disabled={updateProfile.isPending || discardDraft.isPending}
                    >
                      Discard Draft
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Discard this draft?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Your draft and any unsaved edits will be permanently removed. Your published
                        profile will stay live and will be restored in the editor.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep Editing</AlertDialogCancel>
                      <AlertDialogAction onClick={discardSavedDraft} variant="destructive">
                        {discardDraft.isPending ? "Discarding..." : "Discard Draft"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={saveDraft}
                disabled={
                  updateProfile.isPending ||
                  discardDraft.isPending ||
                  isArchived ||
                  (isDraft && !hasUnsavedChanges)
                }
              >
                {updateProfile.isPending && saveTarget.current === "draft" ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Saving...
                  </>
                ) : saveFeedback === "saved" && isDraft && !hasUnsavedChanges ? (
                  <>
                    <Check />
                    Saved
                  </>
                ) : (
                  "Save Draft"
                )}
              </Button>

              <Button
                type="button"
                onClick={publishProfile}
                disabled={
                  updateProfile.isPending ||
                  discardDraft.isPending ||
                  isArchived ||
                  (isPublished && !hasUnsavedChanges)
                }
              >
                {updateProfile.isPending && saveTarget.current === "published" ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Publishing...
                  </>
                ) : saveFeedback === "saved" && isPublished && !hasUnsavedChanges ? (
                  <>
                    <Check />
                    Published
                  </>
                ) : hasPublicProfile ? (
                  "Publish Changes"
                ) : (
                  "Publish Profile"
                )}
              </Button>
            </div>
          </div>
        )}

        {publishValidationMessage && (
          <div
            className="flex max-w-full items-start gap-3 rounded-[10px] border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive page-reveal"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold mb-1">Almost ready to publish</p>
              <p className="leading-relaxed">{publishValidationMessage}</p>
            </div>
          </div>
        )}

        {saveFeedback === "error" && saveMessage && (
          <div
            className="flex max-w-full items-start gap-3 rounded-[10px] border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive page-reveal"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold mb-1">Your profile was not saved</p>
              <p className="leading-relaxed">{saveMessage}</p>
            </div>
          </div>
        )}
      </div>

      <Card className="p-6 md:p-10">
        <Form {...form}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              publishProfile();
            }}
            className="space-y-8"
          >
            <div className="grid grid-cols-2 gap-4 md:gap-8">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <FormField
                control={form.control}
                name="university"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>University</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="qualification"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Degree / Qualification</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. BSc Mathematics (First Class)" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <FormField
                control={form.control}
                name="subjects"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subjects</FormLabel>
                    <FormDescription>
                      One to three, main subject first. Levels go in your summary or your Services.
                      Can't see yours? Ask us to add it.
                    </FormDescription>
                    <SubjectPicker ref={field.ref} value={field.value} onChange={field.onChange} />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Profile Accent Color</FormLabel>
                    <FormDescription>
                      Choose an available accent for your public profile. Each accent can belong to
                      one tutor only.
                    </FormDescription>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger aria-label="Profile accent color">
                          <SelectValue placeholder="Choose an accent" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.values(TutorAccent).map((accent) => {
                          const isAvailable =
                            session?.availableTutorAccents?.includes(accent) ?? false;
                          const isCurrent = field.value === accent;
                          return (
                            <SelectItem
                              key={accent}
                              value={accent}
                              disabled={!isAvailable && !isCurrent}
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  className="h-4 w-4 shrink-0 border border-foreground/10"
                                  style={{ backgroundColor: accent }}
                                />
                                <span>{tutorAccentLabels[accent]}</span>
                                {!isAvailable && !isCurrent && (
                                  <span className="text-muted-foreground">(in use)</span>
                                )}
                              </span>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="availability"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-4">
                    <FormLabel>Availability</FormLabel>
                    <span className="text-xs text-muted-foreground">{field.value.length}/120</span>
                  </div>
                  <FormDescription>
                    When you teach, shown on your Services that don't run on set dates. Leave blank
                    to hide it.
                  </FormDescription>
                  <FormControl>
                    <Input
                      {...field}
                      maxLength={120}
                      placeholder="e.g. Weekday evenings after 4pm and Saturday mornings"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="profileSummary"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-4">
                    <FormLabel>Profile Summary</FormLabel>
                    <span className="text-xs text-muted-foreground">{field.value.length}/200</span>
                  </div>
                  <FormDescription>
                    A short introduction shown beside your name. Keep it specific to you and your
                    students.
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      {...field}
                      maxLength={200}
                      placeholder="e.g. Maya helps students turn half-formed ideas into clear, confident arguments."
                      className="min-h-[88px]"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-6 pt-4 border-t border-border">
              <FormField
                control={form.control}
                name="teachingIntro"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between gap-4">
                      <FormLabel>Teaching Approach</FormLabel>
                      <span className="text-xs text-muted-foreground">
                        {field.value.length}/200
                      </span>
                    </div>
                    <FormDescription>Describe what lessons feel like with you.</FormDescription>
                    <FormControl>
                      <Textarea {...field} maxLength={200} className="min-h-[120px]" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold">Teaching Principles</h3>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Optional: up to three ideas that define your approach, shown on your profile
                    below About. Leave any you don't need blank.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-5">
                  {([0, 1, 2] as const).map((index) => (
                    <div key={index} className="space-y-4 rounded-[10px] border border-border p-4">
                      <FormField
                        control={form.control}
                        name={`teachingPoints.${index}.title`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Point {index + 1} Title</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`teachingPoints.${index}.body`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Textarea {...field} className="min-h-[120px]" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {cvFields.map(({ name, label, description, placeholder }) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between gap-4">
                        <FormLabel>{label}</FormLabel>
                        <span className="text-xs text-muted-foreground">
                          {field.value.length}/4000
                        </span>
                      </div>
                      <FormDescription>{description}</FormDescription>
                      <FormControl>
                        <Textarea
                          {...field}
                          maxLength={4000}
                          placeholder={placeholder}
                          className="min-h-[150px]"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>
          </form>
        </Form>
      </Card>
    </div>
  );
}
