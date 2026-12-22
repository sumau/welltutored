import { Router, type IRouter } from "express";
import healthRouter from "./health";
import contentRouter from "./content";
import enquiriesRouter from "./enquiries";
import servicesRouter from "./services";
import subjectsRouter from "./subjects";
import workspaceRouter from "./workspace";

const router: IRouter = Router();

router.use(healthRouter);
router.use(contentRouter);
router.use(servicesRouter);
router.use(subjectsRouter);
router.use(enquiriesRouter);
router.use(workspaceRouter);

export default router;
