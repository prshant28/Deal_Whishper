import { Router, type IRouter } from "express";
import healthRouter from "./health";
import chatRouter from "./chat";
import searchRouter from "./search";
import voiceRouter from "./voice";

const router: IRouter = Router();

router.use(healthRouter);
router.use(chatRouter);
router.use(searchRouter);
router.use(voiceRouter);

export default router;
