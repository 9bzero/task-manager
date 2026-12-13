import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { TaskStore } from "../src/db";

let server: Server;
let base: string;
let store: TaskStore;

before(async () => {
  process.env.LOG_LEVEL = "silent";
  const { createApp } = await import("../src/app");
  const { TaskStore } = await import("../src/db");
  store = new TaskStore(":memory:", false);
  server = createApp(store).listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert(address && typeof address === "object");
  base = `http://127.0.0.1:${address.port}`;
});

after(() => {
  server.close();
  store.close();
});

async function json(res: Response) {
  return (await res.json()) as Record<string, unknown>;
}

test("health check", async () => {
  const res = await fetch(`${base}/api/healthz`);
  assert.equal(res.status, 200);
  assert.deepEqual(await json(res), { status: "ok" });
});

test("starts empty, stats are zero", async () => {
  const tasks = await (await fetch(`${base}/api/tasks`)).json();
  assert.deepEqual(tasks, []);
  const stats = await json(await fetch(`${base}/api/tasks/stats`));
  assert.deepEqual(stats, {
    total: 0,
    todo: 0,
    in_progress: 0,
    done: 0,
    high_priority: 0,
  });
});

test("create, read, update (PUT and PATCH), delete", async () => {
  const created = await fetch(`${base}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Write tests", priority: "high" }),
  });
  assert.equal(created.status, 201);
  const task = await json(created);
  assert.equal(task.title, "Write tests");
  assert.equal(task.status, "todo"); // default applied
  assert.equal(task.priority, "high");
  assert.equal(task.description, null);
  const id = task.id as number;

  const fetched = await json(await fetch(`${base}/api/tasks/${id}`));
  assert.equal(fetched.id, id);

  const put = await fetch(`${base}/api/tasks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "Write more tests",
      description: "Cover the API",
      status: "in_progress",
      priority: "medium",
    }),
  });
  assert.equal(put.status, 200);
  assert.equal((await json(put)).status, "in_progress");

  const patch = await fetch(`${base}/api/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "done" }),
  });
  assert.equal(patch.status, 200);
  const patched = await json(patch);
  assert.equal(patched.status, "done");
  assert.equal(patched.title, "Write more tests"); // untouched fields kept

  const stats = await json(await fetch(`${base}/api/tasks/stats`));
  assert.deepEqual(stats, {
    total: 1,
    todo: 0,
    in_progress: 0,
    done: 1,
    high_priority: 0,
  });

  const deleted = await fetch(`${base}/api/tasks/${id}`, { method: "DELETE" });
  assert.equal(deleted.status, 200);
  assert.equal((await fetch(`${base}/api/tasks/${id}`)).status, 404);
});

test("validation and not-found errors", async () => {
  const post = (body: unknown) =>
    fetch(`${base}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

  assert.equal((await post({})).status, 400); // missing title
  assert.equal((await post({ title: "  " })).status, 400); // blank title
  assert.equal((await post({ title: "x", status: "nope" })).status, 400);
  assert.equal((await post({ title: "x", priority: "critical" })).status, 400);

  assert.equal((await fetch(`${base}/api/tasks/9999`)).status, 404);
  assert.equal((await fetch(`${base}/api/tasks/abc`)).status, 400);
  assert.equal(
    (await fetch(`${base}/api/tasks/9999`, { method: "DELETE" })).status,
    404,
  );

  const emptyPatch = await fetch(`${base}/api/tasks/1`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(emptyPatch.status, 400);
});

test("demo seed only fills an empty database", async () => {
  const { TaskStore } = await import("../src/db");
  const seeded = new TaskStore(":memory:", true);
  assert.equal(seeded.list().length, 3);
  assert.equal(seeded.seedDemo(), 0); // second call is a no-op
  seeded.close();
});
