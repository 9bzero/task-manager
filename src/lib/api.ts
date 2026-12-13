import {
  useMutation,
  useQuery,
  type UseMutationOptions,
  type UseQueryOptions,
} from "@tanstack/react-query";

/**
 * Typed client for the Express API in server/.
 * In development Vite proxies /api to the API server; in production the
 * API server serves this client itself, so relative paths work for both.
 */

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
}

export interface TaskStats {
  total: number;
  todo: number;
  in_progress: number;
  done: number;
  high_priority: number;
}

export interface TaskInput {
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    let message = `Request failed: ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // keep the status-based message
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const getListTasksQueryKey = () => ["tasks"] as const;
export const getGetTaskQueryKey = (id: number) => ["tasks", id] as const;
export const getGetTaskStatsQueryKey = () => ["tasks", "stats"] as const;

export function useListTasks() {
  return useQuery({
    queryKey: getListTasksQueryKey(),
    queryFn: () => request<Task[]>("/api/tasks"),
  });
}

export function useGetTaskStats() {
  return useQuery({
    queryKey: getGetTaskStatsQueryKey(),
    queryFn: () => request<TaskStats>("/api/tasks/stats"),
  });
}

export function useGetTask(
  id: number,
  options?: { query?: Partial<UseQueryOptions<Task>> },
) {
  return useQuery({
    queryKey: getGetTaskQueryKey(id),
    queryFn: () => request<Task>(`/api/tasks/${id}`),
    ...options?.query,
  });
}

export function useCreateTask(
  options?: UseMutationOptions<Task, Error, { data: TaskInput }>,
) {
  return useMutation({
    mutationFn: ({ data }: { data: TaskInput }) =>
      request<Task>("/api/tasks", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    ...options,
  });
}

export function useUpdateTask(
  options?: UseMutationOptions<Task, Error, { id: number; data: TaskInput }>,
) {
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: TaskInput }) =>
      request<Task>(`/api/tasks/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    ...options,
  });
}

export function useDeleteTask(
  options?: UseMutationOptions<{ success: boolean }, Error, { id: number }>,
) {
  return useMutation({
    mutationFn: ({ id }: { id: number }) =>
      request<{ success: boolean }>(`/api/tasks/${id}`, { method: "DELETE" }),
    ...options,
  });
}
