import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high"]);

const taskFields = {
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().max(5000).nullable().optional(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
};

export const createTaskSchema = z
  .object({
    ...taskFields,
    status: taskStatusSchema.default("todo"),
    priority: taskPrioritySchema.default("medium"),
  })
  .strict();

/** Partial update; at least one known field must be present. */
export const updateTaskSchema = z
  .object(taskFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const healthCheckResponseSchema = z.object({ status: z.literal("ok") });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
