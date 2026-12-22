import { Router, type IRouter, type Request, type Response } from "express";
import {
  ArchiveWorkspaceTutorParams,
  ArchiveWorkspaceTutorResponse,
  CreateWorkspaceTutorBody,
  CreateWorkspaceTutorResponse,
  DeleteWorkspaceTutorParams,
  ListWorkspaceTutorsResponse,
  RestoreWorkspaceTutorParams,
  RestoreWorkspaceTutorResponse,
} from "../schemas";
import {
  createTutor,
  deleteTutor,
  findTutor,
  listTutors,
  newDraftTutor,
  setTutorProfileStatus,
  type TutorProfileStatus,
} from "../../crud/tutors";
import {
  requireOwner,
  requireWorkspaceAccount as workspaceAccount,
} from "../deps";
import { findTutorIntake, findTutorIntakes } from "../../crud/services";
import { ukDate } from "../../domain/uk-time";
import { toTutorResponse } from "../presenters/tutor-presenter";

const router: IRouter = Router();

router.get("/workspace/tutors", async (req, res): Promise<void> => {
  const account = await workspaceAccount(req, res);
  if (!account || !requireOwner(account, res)) return;

  const tutors = await listTutors();
  const intakes = await findTutorIntakes(
    tutors.map((tutor) => tutor.id),
    ukDate(new Date()),
  );
  res.json(
    ListWorkspaceTutorsResponse.parse(
      tutors.map((tutor) => toTutorResponse(tutor, intakes.get(tutor.id)!)),
    ),
  );
});

router.post("/workspace/tutors", async (req, res): Promise<void> => {
  const account = await workspaceAccount(req, res);
  if (!account || !requireOwner(account, res)) return;

  const body = CreateWorkspaceTutorBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Please check the tutor profile fields." });
    return;
  }

  const draft = await newDraftTutor(body.data.name);
  if (!draft) {
    res.status(409).json({
      error: "All approved profile accents are already assigned.",
    });
    return;
  }
  const tutor = await createTutor(draft);

  res.status(201).json(
    // A new Tutor has no Services yet.
    CreateWorkspaceTutorResponse.parse(toTutorResponse(tutor, "full")),
  );
});

/** Archive and restore differ only in the status they set. */
async function changeProfileStatus(
  req: Request,
  res: Response,
  profileStatus: TutorProfileStatus,
  schemas: {
    params: typeof ArchiveWorkspaceTutorParams;
    response: typeof ArchiveWorkspaceTutorResponse;
  },
): Promise<void> {
  const account = await workspaceAccount(req, res);
  if (!account || !requireOwner(account, res)) return;

  const params = schemas.params.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid tutor profile." });
    return;
  }

  if (!(await findTutor(params.data.id))) {
    res.status(404).json({ error: "Tutor profile not found." });
    return;
  }

  const tutor = await setTutorProfileStatus(params.data.id, profileStatus);
  const intake = await findTutorIntake(tutor.id, ukDate(new Date()));

  res.json(schemas.response.parse(toTutorResponse(tutor, intake)));
}

router.post("/workspace/tutors/:id", (req, res) =>
  changeProfileStatus(req, res, "archived", {
    params: ArchiveWorkspaceTutorParams,
    response: ArchiveWorkspaceTutorResponse,
  }),
);

router.put("/workspace/tutors/:id", (req, res) =>
  changeProfileStatus(req, res, "draft", {
    params: RestoreWorkspaceTutorParams,
    response: RestoreWorkspaceTutorResponse,
  }),
);

router.delete("/workspace/tutors/:id", async (req, res): Promise<void> => {
  const account = await workspaceAccount(req, res);
  if (!account || !requireOwner(account, res)) return;

  const params = DeleteWorkspaceTutorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid tutor profile." });
    return;
  }

  if (!(await deleteTutor(params.data.id))) {
    res.status(404).json({ error: "Tutor profile not found." });
    return;
  }

  res.sendStatus(204);
});

export default router;