import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearch } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { subjectsLine, useSubjects } from "@/lib/subjects";
import { invalidateServiceQueries } from "@/lib/service-queries";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, Copy, Loader2, Trash2 } from "lucide-react";
import {
  getGetTutorQueryKey,
  getListWorkspaceServicesQueryKey,
  useGetTutor,
  useCreateWorkspaceService,
  useDeleteWorkspaceService,
  useGetWorkspaceSession,
  useListWaysToLearn,
  useListWorkspaceServices,
  useUpdateWorkspaceService,
  ServiceIntake,
  WayToLearn,
} from "@/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import {
  duplicateServiceForm,
  formToServiceInput,
  newServiceForm,
  serviceTitle,
  serviceToForm,
  SHORT_DESCRIPTION_MAX,
  serviceIntakeLabels,
  type ServiceFormValues,
} from "@/lib/services";

const wholeNumber = (message: string) =>
  z.string().trim().refine((value) => value === "" || /^[1-9]\d*$/.test(value), message);

const serviceSchema = z
  .object({
    way: z.enum(Object.values(WayToLearn) as [WayToLearn, ...WayToLearn[]]),
    title: z.string(),
    note: z.string().max(SHORT_DESCRIPTION_MAX, `Keep it to ${SHORT_DESCRIPTION_MAX} characters.`),
    description: z.string(),
    subject: z.string(),
    level: z.string(),
    free: z.boolean(),
    price: z
      .string()
      .trim()
      .refine((value) => value === "" || /^\d+(\.\d{1,2})?$/.test(value), "Enter pounds, like 45 or 45.50."),
    priceUnit: z.enum(["per-lesson", "total"]),
    minutes: wholeNumber("Enter whole minutes."),
    intake: z.enum(Object.values(ServiceIntake) as [ServiceIntake, ...ServiceIntake[]]),
    maxStudents: wholeNumber("Enter a whole number, at least 1."),
    dated: z.boolean(),
    startsAt: z.string(),
    endsAt: z.string(),
    meetings: wholeNumber("Enter a whole number, at least 1."),
    schedule: z.string(),
  })
  .superRefine((values, ctx) => {
    if (!values.dated) return;
    if (!values.startsAt) {
      ctx.addIssue({ code: "custom", path: ["startsAt"], message: 'Add a start, or untick "Runs on set dates".' });
    }
    if (values.endsAt && values.startsAt && values.endsAt < values.startsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "The end can't be before the start." });
    }
    if (values.endsAt && !values.startsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Add a start first." });
    }
  });

const fieldClass = "rounded-none border-border bg-transparent shadow-none h-10";
// Saved as an empty subject. No option can have the value "", so it needs one
// of its own.
const ALL_SUBJECTS = "all";
const labelClass = "text-xs uppercase tracking-wider text-muted-foreground font-semibold";

function serverMessage(error: unknown, fallback: string) {
  const message = (error as { data?: { error?: unknown } }).data?.error;
  return typeof message === "string" ? message : fallback;
}

export default function WorkspaceServiceEditor() {
  const [, setLocation] = useLocation();
  const params = useParams<{ id?: string }>();
  const isNew = !params.id || params.id === "new";
  const serviceId = isNew ? null : Number(params.id);
  const duplicateOf = Number(new URLSearchParams(useSearch()).get("from")) || null;

  const { data: session } = useGetWorkspaceSession();
  const { data: services, isLoading } = useListWorkspaceServices({
    query: { enabled: Boolean(session?.tutor), queryKey: getListWorkspaceServicesQueryKey() },
  });
  const { data: ways } = useListWaysToLearn();
  const subjects = useSubjects();
  // An empty subject means the subjects on her published profile, which the
  // session's Tutor doesn't have while she has a draft.
  const { data: publishedTutor } = useGetTutor(session?.tutor?.slug ?? "", {
    query: {
      enabled: session?.tutor?.profileStatus === "draft",
      queryKey: getGetTutorQueryKey(session?.tutor?.slug ?? ""),
      retry: false,
    },
  });
  const ownSubjects = (publishedTutor ?? session?.tutor)?.subjects ?? [];
  const allSubjectsLabel = ownSubjects.length
    ? `All my subjects (${subjectsLine(ownSubjects)})`
    : "All my subjects";
  const service = services?.find((item) => item.id === serviceId);
  const original = services?.find((item) => item.id === duplicateOf);

  const createService = useCreateWorkspaceService();
  const updateService = useUpdateWorkspaceService();
  const deleteService = useDeleteWorkspaceService();
  const queryClient = useQueryClient();
  const [saveError, setSaveError] = useState<string | null>(null);

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: newServiceForm(),
  });

  // Fill the form once the list has loaded: the Service itself, or the one
  // being duplicated. Switching between them (Duplicate from an edit) resets.
  const filledFor = useRef<string | null>(null);
  useEffect(() => {
    const key = `${serviceId ?? "new"}:${duplicateOf ?? ""}`;
    if (filledFor.current === key) return;
    if (service) form.reset(serviceToForm(service));
    else if (isNew && original) form.reset(duplicateServiceForm(original));
    else if (isNew && !duplicateOf) form.reset(newServiceForm());
    else return;
    filledFor.current = key;
    setSaveError(null);
  }, [service, original, isNew, serviceId, duplicateOf, form]);

  const refresh = () => invalidateServiceQueries(queryClient, session?.tutor?.slug);

  const onSubmit = (values: ServiceFormValues) => {
    setSaveError(null);
    const data = formToServiceInput(values);
    const onError = (error: unknown) => {
      const message = serverMessage(error, "Couldn't save this Service. Try again.");
      setSaveError(message);
      toast.error(message);
    };
    if (serviceId) {
      updateService.mutate(
        { id: serviceId, data },
        {
          onSuccess: () => {
            toast.success("Service saved.");
            refresh();
            setLocation("/workspace");
          },
          onError,
        },
      );
    } else {
      createService.mutate(
        { data },
        {
          onSuccess: () => {
            toast.success("Service added.");
            refresh();
            setLocation("/workspace");
          },
          onError,
        },
      );
    }
  };

  const onDelete = () => {
    if (!serviceId) return;
    deleteService.mutate(
      { id: serviceId },
      {
        onSuccess: () => {
          toast.success("Service deleted.");
          refresh();
          setLocation("/workspace");
        },
        onError: (error) => toast.error(serverMessage(error, "Couldn't delete this Service.")),
      },
    );
  };

  if (session && !session.tutor) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh] p-6 text-center">
        <h2 className="text-xl font-serif mb-2">No tutor profile yet</h2>
        <p className="text-sm text-muted-foreground">Services belong to a tutor profile. Ask the Owner to assign yours.</p>
      </div>
    );
  }

  if (isLoading || (!session && !services)) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="animate-spin text-muted-foreground w-6 h-6" />
      </div>
    );
  }

  if (!isNew && !service) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh]">
        <h2 className="text-xl font-serif mb-2">Service not found</h2>
        <Link href="/workspace" className="text-sm underline underline-offset-4">Back to the Overview</Link>
      </div>
    );
  }

  const values = form.watch();
  const way = ways?.find((info) => info.way === values.way);
  const saving = createService.isPending || updateService.isPending;
  const heading = isNew
    ? original
      ? `Copy of ${serviceTitle(original, ways)}`
      : "New Service"
    : serviceTitle(service!, ways);

  return (
    <div className="max-w-4xl mx-auto w-full p-6 md:p-12 pb-24">
      <Link href="/workspace" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft size={14} /> Your Services
      </Link>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-serif text-foreground">{heading}</h1>
          <p className="text-sm text-muted-foreground mt-2 max-w-xl">
            {isNew && original
              ? "Everything is copied except the dates. Add the new dates and save."
              : "Services go live on your profile as soon as you save, while your profile is published. Anything on set dates also goes on What's on."}
          </p>
        </div>
        {service && (
          <div className="flex gap-2">
            <Link href={`/workspace/services/new?from=${service.id}`}>
              <Button type="button" variant="outline" className="gap-2">
                <Copy size={14} /> Duplicate
              </Button>
            </Link>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="outline" className="gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive">
                  <Trash2 size={14} /> Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-none border-border">
                <AlertDialogHeader>
                  <AlertDialogTitle className="font-serif">Delete Service</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes "{serviceTitle(service, ways)}".
                    {service.startsAt && !service.ended ? " If anyone has booked a place, tell them yourself." : ""}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-none">Cancel</AlertDialogCancel>
                  <AlertDialogAction className="rounded-none bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={onDelete}>
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      {saveError && (
        <div className="mb-6 flex max-w-xl items-start gap-2 border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{saveError}</p>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8" noValidate>
          <div className="bg-card border border-border p-6 md:p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="way"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Way to learn</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={fieldClass} data-testid="service-way">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-none border-border shadow-md">
                        {(ways ?? []).map((info) => (
                          <SelectItem key={info.way} value={info.way} className="rounded-none">
                            {info.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {way && <FormDescription className="text-xs">{way.short}</FormDescription>}
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Title (optional)</FormLabel>
                    <FormControl>
                      <Input {...field} className={fieldClass} placeholder={way?.plural} />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Leave it blank to show "{way?.plural ?? "the way to learn"}".
                    </FormDescription>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className={labelClass}>Short description</FormLabel>
                  <FormControl>
                    <Textarea {...field} maxLength={SHORT_DESCRIPTION_MAX} className="min-h-[80px] rounded-none border-border bg-transparent shadow-none resize-y text-sm" />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Shown in full on the card: what it covers and who it's for. {field.value.length} of {SHORT_DESCRIPTION_MAX} characters.
                  </FormDescription>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
            {/* The long description is hidden for now, until Tutors ask for
                it. It stays in the form values, so saving keeps any already
                written. */}

            <div className="grid grid-cols-1 md:grid-cols-[2.1fr_0.9fr_1.4fr] gap-6">
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Subject (optional)</FormLabel>
                    <Select
                      onValueChange={(choice) => field.onChange(choice === ALL_SUBJECTS ? "" : choice)}
                      value={field.value || ALL_SUBJECTS}
                    >
                      <FormControl>
                        <SelectTrigger className={fieldClass} data-testid="service-subject">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-none border-border shadow-md">
                        <SelectItem value={ALL_SUBJECTS} className="rounded-none">{allSubjectsLabel}</SelectItem>
                        {[...ownSubjects, ...subjects.filter((subject) => !ownSubjects.includes(subject))].map((subject) => (
                          <SelectItem key={subject} value={subject} className="rounded-none">
                            {subject}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {!field.value && (
                      <FormDescription className="text-xs">
                        Visitors will find this Service under each of your subjects.
                      </FormDescription>
                    )}
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="level"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Level (optional)</FormLabel>
                    <FormControl>
                      <Input {...field} className={fieldClass} placeholder="e.g. GCSE" />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="minutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Length of a lesson (minutes)</FormLabel>
                    <FormControl>
                      <Input {...field} className={fieldClass} inputMode="numeric" />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="bg-card border border-border p-6 md:p-8 space-y-6">
            <h2 className="text-lg font-serif">Price and places</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Price (£)</FormLabel>
                    <FormControl>
                      <Input {...field} className={fieldClass} inputMode="decimal" disabled={values.free} />
                    </FormControl>
                    <FormDescription className="text-xs">Blank shows "Ask about price".</FormDescription>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="priceUnit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Per</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={values.free || values.price.trim() === ""}>
                      <FormControl>
                        <SelectTrigger className={fieldClass}>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-none border-border shadow-md">
                        <SelectItem value="per-lesson" className="rounded-none">per lesson</SelectItem>
                        <SelectItem value="total" className="rounded-none">in total</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="free"
                render={({ field }) => (
                  <FormItem className="md:mt-8">
                    <label className="flex items-center gap-3 text-sm font-medium cursor-pointer">
                      <FormControl>
                        <input
                          type="checkbox"
                          name={field.name}
                          className="h-4 w-4"
                          checked={field.value}
                          onChange={(event) => field.onChange(event.target.checked)}
                        />
                      </FormControl>
                      Free
                    </label>
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FormField
                control={form.control}
                name="intake"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Places</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={fieldClass}>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-none border-border shadow-md">
                        {(Object.keys(serviceIntakeLabels) as ServiceIntake[]).map((intake) => (
                          <SelectItem key={intake} value={intake} className="rounded-none">
                            {serviceIntakeLabels[intake]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="maxStudents"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Most students (optional)</FormLabel>
                    <FormControl>
                      <Input {...field} className={fieldClass} inputMode="numeric" />
                    </FormControl>
                    <FormDescription className="text-xs">Shows as "Up to 6 students" on its tile and when a parent books.</FormDescription>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="bg-card border border-border p-6 md:p-8 space-y-6">
            <FormField
              control={form.control}
              name="dated"
              render={({ field }) => (
                <FormItem>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <FormControl>
                      <input
                        type="checkbox"
                          name={field.name}
                        className="mt-1 h-4 w-4"
                        checked={field.value}
                        onChange={(event) => field.onChange(event.target.checked)}
                        data-testid="service-dated"
                      />
                    </FormControl>
                    <span>
                      <span className="block text-lg font-serif">Runs on set dates</span>
                      <span className="block text-sm text-muted-foreground">
                        A one-off like a mock, or a run like a revision course. It goes on What's on, and booking closes when it starts. Leave unticked for ongoing lessons people ask about.
                      </span>
                    </span>
                  </label>
                </FormItem>
              )}
            />
            {values.dated && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="startsAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={labelClass}>Starts</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" className={fieldClass} />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="endsAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={labelClass}>Ends (optional)</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" min={values.startsAt || undefined} className={fieldClass} />
                      </FormControl>
                      <FormDescription className="text-xs">For a run. A one-off leaves What's on after its day.</FormDescription>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="meetings"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={labelClass}>Number of lessons (optional)</FormLabel>
                      <FormControl>
                        <Input {...field} className={fieldClass} inputMode="numeric" />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="schedule"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={labelClass}>When it meets (optional)</FormLabel>
                      <FormControl>
                        <Input {...field} className={fieldClass} placeholder="e.g. Tuesdays 18:00–19:30, or 10:00–13:00" />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="animate-spin" />}
              {isNew ? "Add Service" : "Save"}
            </Button>
            <Link href="/workspace">
              <Button type="button" variant="outline">Cancel</Button>
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
