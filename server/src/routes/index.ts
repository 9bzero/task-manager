import { Router, type IRouter } from "express";
import type { TaskStore } from "../db";
import healthRouter from "./health";
import { createTasksRouter } from "./tasks";

export function createRouter(store: TaskStore): IRouter {
  const router: IRouter = Router();
  router.use(healthRouter);
  router.use(createTasksRouter(store));
  return router;
}
