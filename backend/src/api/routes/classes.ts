import { Router, type IRouter } from "express";
import {
  GetClassParams,
  GetClassResponse,
  ListClassesResponse,
  ListWaysToLearnResponse,
} from "../schemas";
import {
  findUpcomingClass,
  listPastClasses,
  listPublishedServices,
  listUpcomingClasses,
} from "../../crud/classes";
import { PAST_CLASSES_SHOWN } from "../../domain/classes";
import { WAYS_TO_LEARN, waysToLearn } from "../../domain/ways-to-learn";
import { normalizeTutorTint } from "../../domain/tutor-accents";
import { publicTutorSlug } from "../../domain/tutor-slugs";
import { setPublicTutorCacheHeaders } from "../public-cache";
import { toPublicClass } from "../presenters/class-presenter";

const router: IRouter = Router();

router.get("/classes", async (_req, res): Promise<void> => {
  const now = new Date();
  const [upcoming, past] = await Promise.all([
    listUpcomingClasses(now),
    listPastClasses(now, PAST_CLASSES_SHOWN),
  ]);
  setPublicTutorCacheHeaders(res);
  res.json(
    ListClassesResponse.parse({
      upcoming: upcoming.map(toPublicClass),
      past: past.map(toPublicClass),
    }),
  );
});

router.get("/classes/:id", async (req, res): Promise<void> => {
  const params = GetClassParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const row = await findUpcomingClass(params.data.id, new Date());
  if (!row) {
    res.status(404).json({ error: "Class not found" });
    return;
  }
  setPublicTutorCacheHeaders(res);
  res.json(GetClassResponse.parse(toPublicClass(row)));
});

router.get("/ways-to-learn", async (_req, res): Promise<void> => {
  const services = await listPublishedServices();
  setPublicTutorCacheHeaders(res);
  res.json(
    ListWaysToLearnResponse.parse(
      WAYS_TO_LEARN.map((way) => ({
        way,
        ...waysToLearn[way],
        tutors: services
          .filter((row) => row.service.way === way)
          .map(({ tutor }) => ({
            name: tutor.name,
            slug: publicTutorSlug(tutor.name),
            tint: normalizeTutorTint(tutor.tint),
          })),
      })),
    ),
  );
});

export default router;
