import { Router, type IRouter, type Request, type Response } from "express";
import type { TaskStore } from "../db";
import { createTaskSchema, updateTaskSchema } from "../schemas";

function parseId(req: Request, res: Response): number | null {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid task id" });
    return null;
  }
  return id;
}

export function createTasksRouter(store: TaskStore): IRouter {
  const router: IRouter = Router();

  router.get("/tasks", (_req, res) => {
    res.json(store.list());
  });

  // Must be registered before /tasks/:id
  router.get("/tasks/stats", (_req, res) => {
    res.json(store.stats());
  });

  router.get("/tasks/:id", (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;
    const task = store.get(id);
    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    res.json(task);
  });

  router.post("/tasks", (req, res) => {
    const parsed = createTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid data", details: parsed.error.issues });
      return;
    }
    res.status(201).json(store.create(parsed.data));
  });

  const update = (req: Request, res: Response) => {
    const id = parseId(req, res);
    if (id === null) return;
    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid data", details: parsed.error.issues });
      return;
    }
    const task = store.update(id, parsed.data);
    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    res.json(task);
  };
  router.put("/tasks/:id", update);
  router.patch("/tasks/:id", update);

  router.delete("/tasks/:id", (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;
    if (!store.delete(id)) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    res.json({ success: true });
  });

  return router;
}
