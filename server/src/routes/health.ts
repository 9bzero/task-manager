import { Router, type IRouter } from "express";
import { healthCheckResponseSchema } from "../schemas";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  res.json(healthCheckResponseSchema.parse({ status: "ok" }));
});

export default router;
