import { Router, type IRouter, type Request, type Response } from "express";
import {
  CreateWorkspaceServiceBody,
  CreateWorkspaceServiceResponse,
  DeleteWorkspaceServiceParams,
  ListWorkspaceServicesResponse,
  UpdateWorkspaceServiceBody,
  UpdateWorkspaceServiceParams,
  UpdateWorkspaceServiceResponse,
} from "../schemas";
import {
  createService,
  deleteService,
  findService,
  listTutorServices,
  updateService,
} from "../../crud/services";
import type { InsertService, ServiceRow } from "../../models";
import { serviceDatesProblem } from "../../domain/services";
import { fromUkLocal } from "../../domain/uk-time";
import { requireApproved, requireWorkspaceAccount } from "../deps";
import { inServiceOrder, toWorkspaceService } from "../presenters/service-presenter";

// Services belong to the signed-in Tutor alone: the Owner has no access to
// another Tutor's here, so ownership is the account's own tutor. They sit
// outside the profile Draft and go live straight away while she is published.

const router: IRouter = Router();

type ServiceBody = Partial<{
  way: ServiceRow["way"];
  title: string | null;
  note: string | null;
  description: string | null;
  subject: string | null;
  level: string | null;
  pricePence: number | null;
  priceUnit: ServiceRow["priceUnit"];
  minutes: number | null;
  intake: ServiceRow["intake"];
  maxStudents: number | null;
  startsAt: string | null;
  endsAt: string | null;
  meetings: number | null;
  schedule: string | null;
}>;

const TEXT_FIELDS = ["title", "note", "description", "subject", "level", "schedule"] as const;
const PLAIN_FIELDS = ["way", "pricePence", "priceUnit", "minutes", "intake", "maxStudents", "meetings"] as const;

/** The signed-in account's tutor id, or null once a response is sent. */
async function ownTutorId(req: Request, res: Response): Promise<number | null> {
  const account = await requireWorkspaceAccount(req, res);
  if (!account || !requireApproved(account, res)) return null;
  if (!account.tutorId) {
    res.status(403).json({ error: "A tutor profile must be assigned first." });
    return null;
  }
  return account.tutorId;
}

/** One of the signed-in Tutor's Services, or null once a response is sent. */
async function ownService(id: number, tutorId: number, res: Response) {
  const service = await findService(id);
  if (!service || service.tutorId !== tutorId) {
    res.status(404).json({ error: "Service not found" });
    return null;
  }
  return service;
}

/**
 * The columns a body sets, merged over `current`: blank text becomes null,
 * and UK clock times become instants. Returns an error message instead when
 * the result doesn't hold together.
 */
function serviceValues(
  body: ServiceBody,
  current?: ServiceRow,
): Partial<InsertService> | string {
  const values: Partial<InsertService> = {};
  for (const field of TEXT_FIELDS) {
    if (body[field] !== undefined) values[field] = body[field]?.trim() || null;
  }
  for (const field of PLAIN_FIELDS) {
    if (body[field] !== undefined) Object.assign(values, { [field]: body[field] });
  }
  for (const field of ["startsAt", "endsAt"] as const) {
    const local = body[field];
    if (local === undefined) continue;
    if (local === null) {
      values[field] = null;
      continue;
    }
    const instant = fromUkLocal(local);
    if (!instant) return "Please check the dates.";
    values[field] = instant;
  }

  const next = { ...current, ...values };
  const startsAt = next.startsAt ?? null;
  const datesProblem = serviceDatesProblem({ startsAt, endsAt: next.endsAt ?? null });
  if (datesProblem) return datesProblem;
  if (next.priceUnit && next.pricePence == null) {
    return "Give a price before saying what it covers.";
  }
  // Meetings and a schedule only mean something on set dates.
  if (!startsAt) {
    values.meetings = null;
    values.schedule = null;
  }
  return values;
}

router.get("/workspace/services", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const now = new Date();
  const services = await listTutorServices(tutorId);
  res.json(
    ListWorkspaceServicesResponse.parse(
      inServiceOrder(services).map((service) => toWorkspaceService(service, now)),
    ),
  );
});

router.post("/workspace/services", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const body = CreateWorkspaceServiceBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Please check the service fields." });
    return;
  }
  const values = serviceValues(body.data);
  if (typeof values === "string") {
    res.status(400).json({ error: values });
    return;
  }
  const service = await createService({ ...values, way: body.data.way, tutorId });
  res.status(201).json(CreateWorkspaceServiceResponse.parse(toWorkspaceService(service)));
});

router.patch("/workspace/services/:id", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const params = UpdateWorkspaceServiceParams.safeParse(req.params);
  const body = UpdateWorkspaceServiceBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Please check the service fields." });
    return;
  }
  const current = await ownService(params.data.id, tutorId, res);
  if (!current) return;
  const values = serviceValues(body.data, current);
  if (typeof values === "string") {
    res.status(400).json({ error: values });
    return;
  }
  const service = Object.keys(values).length
    ? await updateService(current.id, values)
    : current;
  res.json(UpdateWorkspaceServiceResponse.parse(toWorkspaceService(service)));
});

router.delete("/workspace/services/:id", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const params = DeleteWorkspaceServiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid service." });
    return;
  }
  const current = await ownService(params.data.id, tutorId, res);
  if (!current) return;
  await deleteService(current.id);
  res.sendStatus(204);
});

export default router;
