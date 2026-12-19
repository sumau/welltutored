import { Router, type IRouter } from "express";
import {
  GetResourceParams,
  GetResourceResponse,
  GetTutorParams,
  GetTutorResponse,
  ListResourcesQueryParams,
  ListResourcesResponse,
  ListTutorsResponse,
} from "../schemas";
import type { resourcesTable, tutorsTable } from "../../models";
import { truncateAtWordBoundary } from "../../domain/text";
import { tutorNameFields } from "../../domain/tutor-names";
import { publicTutorSlug } from "../../domain/tutor-slugs";
import { normalizeTutorTint } from "../../domain/tutor-accents";
import { findPublishedTutor, listPublishedTutors } from "../../crud/tutors";
import {
  findPublishedResource,
  listPublishedResources,
  listRelatedResources,
  searchPublishedResources,
} from "../../crud/resources";
import { listPublishedServices, listUpcomingClasses } from "../../crud/classes";
import { setPublicTutorCacheHeaders } from "../public-cache";
import { toResourceSummary } from "../presenters/resource-presenter";
import {
  byWayOrder,
  toPublicClass,
  toPublicService,
} from "../presenters/class-presenter";

const router: IRouter = Router();

function toResource(row: {
  resource: typeof resourcesTable.$inferSelect;
  tutor: Pick<typeof tutorsTable.$inferSelect, "name" | "tint">;
}) {
  return toResourceSummary(row.resource, row.tutor);
}

/** Each Tutor's Services and upcoming Classes, by Tutor id. */
async function servicesAndClasses(tutorIds?: number[]) {
  const [services, classes] = await Promise.all([
    listPublishedServices(tutorIds),
    listUpcomingClasses(new Date(), tutorIds),
  ]);
  return (tutorId: number) => ({
    services: byWayOrder(
      services
        .filter((row) => row.service.tutorId === tutorId)
        .map((row) => toPublicService(row.service)),
    ),
    classes: classes
      .filter((row) => row.tutor.id === tutorId)
      .map(toPublicClass),
  });
}

router.get("/tutors", async (_req, res): Promise<void> => {
  const [tutors, resources, offers] = await Promise.all([
    listPublishedTutors(),
    listPublishedResources(),
    servicesAndClasses(),
  ]);

  const payload = tutors.map((tutor) => ({
    id: tutor.id,
    slug: publicTutorSlug(tutor.name),
    ...tutorNameFields(tutor),
    initials: tutor.initials,
    subject: tutor.subject,
    support: tutor.support,
    profileSummary: tutor.profileSummary,
    university: tutor.university,
    qualification: tutor.qualification,
    bio: tutor.bio,
    experience: tutor.experience,
    education: tutor.education,
    teachingIntro: truncateAtWordBoundary(tutor.teachingIntro, 200),
    teachingPoints: tutor.teachingPoints,
    rate: Number(tutor.rate),
    availability: tutor.availability,
    intake: tutor.intake,
    tint: normalizeTutorTint(tutor.tint),
    resources: resources
      .filter((row) => row.resource.tutorId === tutor.id)
      .map(toResource),
    ...offers(tutor.id),
  }));

  setPublicTutorCacheHeaders(res);
  res.json(ListTutorsResponse.parse(payload));
});

router.get("/tutors/:slug", async (req, res): Promise<void> => {
  const params = GetTutorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const tutor = await findPublishedTutor(params.data.slug);

  if (!tutor) {
    res.status(404).json({ error: "Tutor not found" });
    return;
  }

  const [resources, offers] = await Promise.all([
    listPublishedResources(),
    servicesAndClasses([tutor.id]),
  ]);
  setPublicTutorCacheHeaders(res);
  res.json(
    GetTutorResponse.parse({
      id: tutor.id,
      slug: publicTutorSlug(tutor.name),
      ...tutorNameFields(tutor),
      initials: tutor.initials,
      subject: tutor.subject,
      support: tutor.support,
      profileSummary: tutor.profileSummary,
      university: tutor.university,
      qualification: tutor.qualification,
      bio: tutor.bio,
      experience: tutor.experience,
      education: tutor.education,
      teachingIntro: truncateAtWordBoundary(tutor.teachingIntro, 200),
      teachingPoints: tutor.teachingPoints,
      rate: Number(tutor.rate),
      availability: tutor.availability,
      intake: tutor.intake,
      tint: normalizeTutorTint(tutor.tint),
      resources: resources
        .filter((row) => row.resource.tutorId === tutor.id)
        .map(toResource),
      ...offers(tutor.id),
    }),
  );
});

router.get("/resources", async (req, res): Promise<void> => {
  const params = ListResourcesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const page = params.data.page ?? 1;
  const pageSize = params.data.pageSize ?? 9;
  const { rows, total } = await searchPublishedResources({
    subject: params.data.subject,
    query: params.data.query,
    page,
    pageSize,
  });

  res.json(
    ListResourcesResponse.parse({
      items: rows.map(toResource),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }),
  );
});

router.get("/resources/:slug", async (req, res): Promise<void> => {
  const params = GetResourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const row = await findPublishedResource(params.data.slug);

  if (!row) {
    res.status(404).json({ error: "Resource not found" });
    return;
  }

  const relatedRows = await listRelatedResources(row.resource.tutorId);

  res.json(
    GetResourceResponse.parse({
      ...toResource(row),
      body: row.resource.body,
      sections: row.resource.sections,
      related: relatedRows
        .filter((item) => item.resource.id !== row.resource.id)
        .slice(0, 3)
        .map(toResource),
    }),
  );
});

export default router;