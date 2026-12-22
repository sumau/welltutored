import { Router, type IRouter } from "express";
import { ListSubjectsResponse } from "../schemas";
import { SUBJECTS } from "../../domain/subjects";

const router: IRouter = Router();

router.get("/subjects", (_req, res): void => {
  res.json(ListSubjectsResponse.parse(SUBJECTS));
});

export default router;
