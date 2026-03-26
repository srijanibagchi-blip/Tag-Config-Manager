import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tagsRouter from "./tags";
import usersRouter from "./users";
import seedRouter from "./seed";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tagsRouter);
router.use(usersRouter);
router.use(seedRouter);

export default router;
