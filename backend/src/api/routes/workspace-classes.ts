import { Router, type IRouter, type Response } from "express";
import {
  CreateWorkspaceClassBody,
  CreateWorkspaceClassResponse,
  DeleteWorkspaceClassParams,
  DeleteWorkspaceServiceParams,
  ListWorkspaceServicesResponse,
  SaveWorkspaceServiceBody,
  SaveWorkspaceServiceParams,
  SaveWorkspaceServiceResponse,
  UpdateWorkspaceClassBody,
  UpdateWorkspaceClassParams,
  UpdateWorkspaceClassResponse,
} from "../schemas";
import {
  createClass,
  deleteClass,
  deleteService,
  findClass,
  findTutorService,
  listTutorServicesWithClasses,
  saveService,
  updateClass,
} from "../../crud/classes";
import type { WorkspaceAccount } from "../../crud/workspace-accounts";
import { isValidClassSpan } from "../../domain/classes";
import { fromUkLocal } from "../../domain/uk-time";
import { isDatedWay, waysToLearn } from "../../domain/ways-to-learn";
import { requireApproved, requireWorkspaceAccount } from "../deps";
import {
  byWayOrder,
  toWorkspaceClass,
  toWorkspaceService,
} from "../presenters/class-presenter";

// Services and Classes belong to the signed-in Tutor alone: the Owner has no
// access to another Tutor's here, so ownership is the account's own tutor.

const router: IRouter = Router();

/** The signed-in account's tutor id, or null once a response is sent. */
async function ownTutorId(
  req: Parameters<typeof requireWorkspaceAccount>[0],
  res: Response,
): Promise<number | null> {
  const account: WorkspaceAccount | null = await requireWorkspaceAccount(req, res);
  if (!account || !requireApproved(account, res)) return null;
  if (!account.tutorId) {
    res.status(403).json({ error: "A tutor profile must be assigned first." });
    return null;
  }
  return account.tutorId;
}

/** A UK clock time as an instant; undefined when absent, false when invalid. */
function readUkTime(value: string | null | undefined): Date | null | undefined | false {
  if (value === undefined || value === null) return value;
  return fromUkLocal(value) ?? false;
}

router.get("/workspace/services", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const rows = await listTutorServicesWithClasses(tutorId);
  res.json(
    ListWorkspaceServicesResponse.parse(
      byWayOrder(rows.map((row) => toWorkspaceService(row.service, row.classes))),
    ),
  );
});

router.put("/workspace/services/:way", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const params = SaveWorkspaceServiceParams.safeParse(req.params);
  const body = SaveWorkspaceServiceBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Please check the service fields." });
    return;
  }
  const { way } = params.data;
  const dated = isDatedWay(way);
  if (!dated && body.data.minutes == null) {
    res.status(400).json({
      error: `Give the length of your ${waysToLearn[way].plural.toLowerCase()}.`,
    });
    return;
  }
  const service = await saveService(tutorId, way, {
    note: body.data.note?.trim() ?? "",
    minutes: dated ? null : (body.data.minutes ?? null),
    pricePence: dated ? null : (body.data.pricePence ?? null),
  });
  const rows = await listTutorServicesWithClasses(tutorId);
  const classes = rows.find((row) => row.service.id === service.id)?.classes ?? [];
  res.json(SaveWorkspaceServiceResponse.parse(toWorkspaceService(service, classes)));
});

router.delete("/workspace/services/:way", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const params = DeleteWorkspaceServiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid way to learn." });
    return;
  }
  const service = await findTutorService(tutorId, params.data.way);
  if (!service || !(await deleteService(service.id))) {
    res.status(404).json({ error: "Service not found" });
    return;
  }
  res.sendStatus(204);
});

router.post("/workspace/classes", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const body = CreateWorkspaceClassBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Please check the class fields." });
    return;
  }
  const { way } = body.data;
  if (!isDatedWay(way)) {
    res.status(400).json({
      error: `${waysToLearn[way].plural} are arranged by enquiry and have no classes.`,
    });
    return;
  }
  const service = await findTutorService(tutorId, way);
  if (!service) {
    res.status(400).json({
      error: `Offer ${waysToLearn[way].plural.toLowerCase()} before adding a class.`,
    });
    return;
  }
  const startsAt = readUkTime(body.data.startsAt);
  const endsAt = readUkTime(body.data.endsAt);
  if (!startsAt || endsAt === false || !isValidClassSpan({ startsAt, endsAt: endsAt ?? null })) {
    res.status(400).json({ error: "Check the class dates: it can't end before it starts." });
    return;
  }
  const created = await createClass({
    serviceId: service.id,
    title: body.data.title.trim(),
    description: body.data.description.trim(),
    subject: body.data.subject.trim(),
    level: body.data.level.trim(),
    minutes: body.data.minutes,
    meetings: body.data.meetings ?? 1,
    pricePence: body.data.pricePence ?? null,
    startsAt,
    endsAt: endsAt ?? null,
  });
  res.status(201).json(CreateWorkspaceClassResponse.parse(toWorkspaceClass(created, way)));
});

router.patch("/workspace/classes/:id", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const params = UpdateWorkspaceClassParams.safeParse(req.params);
  const body = UpdateWorkspaceClassBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Please check the class fields." });
    return;
  }
  const current = await findClass(params.data.id);
  if (!current) {
    res.status(404).json({ error: "Class not found" });
    return;
  }
  if (current.tutorId !== tutorId) {
    res.status(403).json({ error: "You cannot edit this class." });
    return;
  }
  const startsAt = readUkTime(body.data.startsAt);
  const endsAt = readUkTime(body.data.endsAt);
  const span = {
    startsAt: startsAt || current.class.startsAt,
    endsAt: endsAt === undefined ? current.class.endsAt : endsAt || null,
  };
  if (startsAt === false || endsAt === false || !isValidClassSpan(span)) {
    res.status(400).json({ error: "Check the class dates: it can't end before it starts." });
    return;
  }
  const { title, description, subject, level, ...rest } = body.data;
  const updated = await updateClass(params.data.id, {
    ...rest,
    ...(title !== undefined ? { title: title.trim() } : {}),
    ...(description !== undefined ? { description: description.trim() } : {}),
    ...(subject !== undefined ? { subject: subject.trim() } : {}),
    ...(level !== undefined ? { level: level.trim() } : {}),
    startsAt: span.startsAt,
    endsAt: span.endsAt,
  });
  res.json(UpdateWorkspaceClassResponse.parse(toWorkspaceClass(updated, current.way)));
});

router.delete("/workspace/classes/:id", async (req, res): Promise<void> => {
  const tutorId = await ownTutorId(req, res);
  if (!tutorId) return;
  const params = DeleteWorkspaceClassParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid class." });
    return;
  }
  const current = await findClass(params.data.id);
  if (!current) {
    res.status(404).json({ error: "Class not found" });
    return;
  }
  if (current.tutorId !== tutorId) {
    res.status(403).json({ error: "You cannot delete this class." });
    return;
  }
  await deleteClass(params.data.id);
  res.sendStatus(204);
});

export default router;
