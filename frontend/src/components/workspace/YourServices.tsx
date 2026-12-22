import * as React from "react";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarDays, Copy, Edit, Plus, Trash2 } from "lucide-react";
import {
  useDeleteWorkspaceService,
  useGetWorkspaceSession,
  useListWaysToLearn,
  useListWorkspaceServices,
  type WayToLearnInfo,
  type WorkspaceService,
} from "@/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
import { intakeLabels, intakePillDotClasses } from "@/lib/intake";
import { invalidateServiceQueries } from "@/lib/service-queries";
import { serviceStatus, serviceTitle, ukToday } from "@/lib/services";

// "Your Services" on the Workspace dashboard: the signed-in Tutor's current
// Services in the API's order (ongoing by Way to learn, then dated by start),
// and the ended ones under Past, most recent first.
export function YourServices() {
  const { data: session } = useGetWorkspaceSession();
  const { data: services, isLoading } = useListWorkspaceServices();
  const { data: ways } = useListWaysToLearn();
  const deleteService = useDeleteWorkspaceService();
  const queryClient = useQueryClient();
  const today = ukToday();

  const current = services?.filter((service) => !service.ended) ?? [];
  const past = services?.filter((service) => service.ended).reverse() ?? [];

  const handleDelete = (id: number) => {
    deleteService.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success("Service deleted.");
          invalidateServiceQueries(queryClient, session?.tutor?.slug);
        },
        onError: () => toast.error("Couldn't delete this Service."),
      },
    );
  };

  const list = (items: WorkspaceService[]) => (
    <ul role="list" className="grid gap-2">
      {items.map((service) => (
        <ServiceRow key={service.id} service={service} ways={ways} today={today} onDelete={() => handleDelete(service.id)} />
      ))}
    </ul>
  );

  return (
    <section className="mb-16" aria-labelledby="your-services-heading" data-testid="your-services">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 id="your-services-heading" className="text-xl font-serif">Your Services</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-xl">
            Each thing you offer: a one-to-one, a pair, a mock on a set date. They go live on your profile as soon as you save, while it's published.
          </p>
          {services && session?.tutor && (
            <p className="text-sm mt-2 max-w-xl" data-testid="your-intake">
              {current.length > 0 ? (
                <>
                  Visitors see: <strong className="font-semibold">{intakeLabels[session.tutor.intake]}</strong>. This comes from your Services.
                </>
              ) : (
                "Add a Service to receive enquiries."
              )}
            </p>
          )}
        </div>
        <Link href="/workspace/services/new">
          <Button className="gap-2"><Plus size={14} /> Add Service</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid gap-2">
          {[1, 2].map((i) => (
            <div key={i} className="border border-border bg-card px-4 py-3"><Skeleton className="h-5 w-2/3" /></div>
          ))}
        </div>
      ) : current.length > 0 ? (
        list(current)
      ) : (
        <div className="border border-border border-dashed p-10 text-center flex flex-col items-center">
          <div className="w-12 h-12 bg-muted flex items-center justify-center rounded-full mb-4">
            <CalendarDays className="text-muted-foreground w-6 h-6" />
          </div>
          <h3 className="text-lg font-serif mb-2">No Services yet</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Add each thing you offer: one-to-one lessons, a class on set dates, a mock.
          </p>
        </div>
      )}

      {past.length > 0 && (
        <div className="mt-10">
          <h3 className="text-lg font-serif text-muted-foreground">Past</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-4">Ended, so off What's on. Duplicate one to run it again.</p>
          {list(past)}
        </div>
      )}
    </section>
  );
}

function ServiceRow({
  service,
  ways,
  today,
  onDelete,
}: {
  service: WorkspaceService;
  ways: WayToLearnInfo[] | undefined;
  today: string;
  onDelete: () => void;
}) {
  const title = serviceTitle(service, ways);
  const status = serviceStatus(service, today);
  const wayLabel = ways?.find((info) => info.way === service.way)?.label;

  return (
    <li className={`border border-border bg-card flex flex-wrap items-center gap-4 px-4 py-3 ${service.ended ? "text-muted-foreground" : ""}`} data-testid="service-row">
      <span className="w-40 shrink-0 text-sm font-medium">
        {service.startsAt ? format(parseISO(service.startsAt), "EEE d MMM yyyy") : "Ongoing"}
      </span>
      <Link href={`/workspace/services/${service.id}`} className="flex-1 group">
        <span className="block font-serif text-base group-hover:text-primary transition-colors">{title}</span>
        {service.title && wayLabel && <span className="block text-xs text-muted-foreground">{wayLabel}</span>}
      </Link>
      <span className="inline-flex items-center gap-2 text-xs font-semibold">
        <span
          className={`w-2 h-2 rounded-full ${status.muted ? "bg-foreground/40" : intakePillDotClasses[service.intake]}`}
          aria-hidden="true"
        />
        {status.label}
      </span>
      <span className="flex items-center gap-1">
        <Link href={`/workspace/services/${service.id}`}>
          <Button variant="ghost" size="sm" className="gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
            <Edit size={14} /> Edit
          </Button>
        </Link>
        <Link href={`/workspace/services/new?from=${service.id}`}>
          <Button variant="ghost" size="sm" className="gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
            <Copy size={14} /> Duplicate
          </Button>
        </Link>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-xs text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label={`Delete ${title}`}>
              <Trash2 size={14} />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-none border-border">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-serif">Delete Service</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes "{title}".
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
      </span>
    </li>
  );
}
