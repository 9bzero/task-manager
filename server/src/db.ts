import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { CreateTaskInput, UpdateTaskInput } from "./schemas";

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  priority: "low" | "medium" | "high";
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

interface TaskRow {
  id: number;
  title: string;
  description: string | null;
  status: Task["status"];
  priority: Task["priority"];
  created_at: string;
  updated_at: string;
}

const DEMO_TASKS: CreateTaskInput[] = [
  {
    title: "Welcome to Task Manager",
    description: "This demo task was seeded on first run. Edit or delete it freely.",
    status: "todo",
    priority: "medium",
  },
  {
    title: "Try the filters",
    description: "Use the status tabs on the dashboard to filter tasks.",
    status: "in_progress",
    priority: "low",
  },
  {
    title: "Create your first real task",
    description: null,
    status: "todo",
    priority: "high",
  },
];

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class TaskStore {
  private db: DatabaseSync;

  /**
   * @param filename SQLite file path, or ":memory:" for tests.
   * @param seedDemo Insert demo tasks when the table is empty.
   */
  constructor(filename: string, seedDemo = true) {
    if (filename !== ":memory:") {
      mkdirSync(path.dirname(path.resolve(filename)), { recursive: true });
    }
    this.db = new DatabaseSync(filename);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'todo'
          CHECK (status IN ('todo', 'in_progress', 'done')),
        priority TEXT NOT NULL DEFAULT 'medium'
          CHECK (priority IN ('low', 'medium', 'high')),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );
    `);
    if (seedDemo) this.seedDemo();
  }

  /** Insert demo tasks only when the table is empty. Returns rows inserted. */
  seedDemo(): number {
    const { count } = this.db
      .prepare("SELECT COUNT(*) AS count FROM tasks")
      .get() as { count: number };
    if (count > 0) return 0;
    for (const task of DEMO_TASKS) this.create(task);
    return DEMO_TASKS.length;
  }

  list(): Task[] {
    const rows = this.db
      .prepare("SELECT * FROM tasks ORDER BY created_at ASC, id ASC")
      .all() as unknown as TaskRow[];
    return rows.map(toTask);
  }

  get(id: number): Task | undefined {
    const row = this.db
      .prepare("SELECT * FROM tasks WHERE id = ?")
      .get(id) as TaskRow | undefined;
    return row ? toTask(row) : undefined;
  }

  create(input: CreateTaskInput): Task {
    const result = this.db
      .prepare(
        "INSERT INTO tasks (title, description, status, priority) VALUES (?, ?, ?, ?)",
      )
      .run(input.title, input.description ?? null, input.status, input.priority);
    return this.get(Number(result.lastInsertRowid))!;
  }

  update(id: number, input: UpdateTaskInput): Task | undefined {
    const existing = this.get(id);
    if (!existing) return undefined;
    const next = { ...existing, ...input };
    this.db
      .prepare(
        `UPDATE tasks
         SET title = ?, description = ?, status = ?, priority = ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`,
      )
      .run(next.title, next.description ?? null, next.status, next.priority, id);
    return this.get(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
    return result.changes > 0;
  }

  stats(): TaskStats {
    const row = this.db
      .prepare(
        `SELECT
           COUNT(*) AS total,
           COALESCE(SUM(status = 'todo'), 0) AS todo,
           COALESCE(SUM(status = 'in_progress'), 0) AS in_progress,
           COALESCE(SUM(status = 'done'), 0) AS done,
           COALESCE(SUM(priority = 'high'), 0) AS high_priority
         FROM tasks`,
      )
      .get() as unknown as TaskStats;
    return {
      total: Number(row.total),
      todo: Number(row.todo),
      in_progress: Number(row.in_progress),
      done: Number(row.done),
      high_priority: Number(row.high_priority),
    };
  }

  close(): void {
    this.db.close();
  }
}

/** Default on-disk location; override with DATABASE_PATH. */
export function defaultDbPath(): string {
  return process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "tasks.db");
}

export function openDefaultStore(): TaskStore {
  return new TaskStore(defaultDbPath(), process.env.SEED_DEMO !== "false");
}
