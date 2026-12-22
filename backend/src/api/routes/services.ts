import { Router, type IRouter } from "express";
import {
  ListServicesQueryParams,
  ListServicesResponse,
  ListWaysToLearnResponse,
} from "../schemas";
import {
  findTutorIntakes,
  listCurrentPublishedServices,
  listPastServices,
  listUpcomingServices,
} from "../../crud/services";
import { PAST_SERVICES_SHOWN } from "../../domain/services";
import { ukDate } from "../../domain/uk-time";
import { WAYS_TO_LEARN, waysToLearn } from "../../domain/ways-to-learn";
import { normalizeTutorTint } from "../../domain/tutor-accents";
import { publicTutorSlug } from "../../domain/tutor-slugs";
import { setPublicTutorCacheHeaders } from "../public-cache";
import { toListedService } from "../presenters/service-presenter";

const router: IRouter = Router();

router.get("/services", async (req, res): Promise<void> => {
  const query = ListServicesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Give `when` as upcoming or past." });
    return;
  }
  const today = ukDate(new Date());
  const rows =
    query.data.when === "upcoming"
      ? await listUpcomingServices(today)
      : await listPastServices(today, PAST_SERVICES_SHOWN);
  const intakes = await findTutorIntakes([...new Set(rows.map((row) => row.tutor.id))], today);
  setPublicTutorCacheHeaders(res);
  res.json(
    ListServicesResponse.parse(
      rows.map((row) => toListedService(row, intakes.get(row.tutor.id)!)),
    ),
  );
});

router.get("/ways-to-learn", async (_req, res): Promise<void> => {
  const rows = await listCurrentPublishedServices(ukDate(new Date()));
  setPublicTutorCacheHeaders(res);
  res.json(
    ListWaysToLearnResponse.parse(
      WAYS_TO_LEARN.map((way) => {
        const tutors = new Map<number, (typeof rows)[number]["tutor"]>();
        for (const row of rows) {
          if (row.service.way === way) tutors.set(row.tutor.id, row.tutor);
        }
        return {
          way,
          ...waysToLearn[way],
          tutors: [...tutors.values()].map((tutor) => ({
            name: tutor.name,
            slug: publicTutorSlug(tutor.name),
            tint: normalizeTutorTint(tutor.tint),
          })),
        };
      }),
    ),
  );
});

export default router;
