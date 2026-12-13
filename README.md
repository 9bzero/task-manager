# task-manager

Full-stack task management app. React frontend, Express API, SQLite database —
one self-contained repository, no external services to provision.

## Stack

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS 4 + TanStack Query
- **Backend:** Node.js (>= 22.13) + Express 5
- **Database:** SQLite via Node's built-in `node:sqlite` — a single file at
  `./data/tasks.db` (created automatically; no database server, no native
  dependencies to compile)
- **Validation:** Zod on the API (and in the task form)

## Features

- Create, edit, and delete tasks (title, description, status, priority)
- Status workflow: To Do / In Progress / Done, with dashboard filters
- Priority levels: Low / Medium / High
- Dashboard stats (totals per status, high-priority count)
- Full REST API — all state lives in SQLite, nothing in localStorage
- Three demo tasks are seeded into an empty database on first run
  (disable with `SEED_DEMO=false`)

## Quick start

Requires Node.js >= 22.13 (for the built-in SQLite module).

```bash
npm ci
npm run dev        # API on :3001 + Vite dev server on http://localhost:5173
```

That's it — no `.env` file is required. The database file and demo tasks are
created on first start. Open http://localhost:5173; the API health check is
at http://localhost:3001/api/healthz.

To start with an empty board instead of the demo tasks:

```bash
SEED_DEMO=false npm run dev
```

`npm run seed` inserts the three demo tasks, but only into an empty
database — running it again does nothing. To reset everything, stop the
server and delete `data/tasks.db` (plus `data/tasks.db-wal` /
`data/tasks.db-shm` if present); the next start recreates it.

### Production

```bash
npm run build      # builds the client (dist/public) and the API (dist/server)
npm start          # one process serves both the API and the client on :3001
```

## Configuration

All optional; see `.env.example`. Note the app reads real environment
variables — it does not load a `.env` file by itself, so export them in your
shell or process manager.

| Variable        | Default           | Purpose                                             |
| --------------- | ----------------- | --------------------------------------------------- |
| `PORT`          | `3001`            | API port (in production, also serves the client)    |
| `DATABASE_PATH` | `./data/tasks.db` | SQLite file location (`:memory:` for ephemeral)     |
| `SEED_DEMO`     | _(enabled)_       | Set to `false` to skip demo-task seeding            |
| `LOG_LEVEL`     | `info`            | pino log level                                      |

## Scripts

| Script              | What it does                                            |
| ------------------- | ------------------------------------------------------- |
| `npm run dev`       | API (tsx watch) + Vite together                         |
| `npm run dev:api`   | API only, with reload                                   |
| `npm run dev:web`   | Vite only (proxies `/api` to the API port)              |
| `npm run build`     | Production build of client and server                   |
| `npm start`         | Run the production build                                |
| `npm run seed`      | Insert demo tasks if the database is empty (idempotent) |
| `npm test`          | API integration tests (in-memory SQLite, node:test)     |
| `npm run typecheck` | TypeScript check for client and server                  |

## API

```
GET    /api/healthz        -> { "status": "ok" }
GET    /api/tasks          -> Task[]
GET    /api/tasks/stats    -> { total, todo, in_progress, done, high_priority }
GET    /api/tasks/:id      -> Task
POST   /api/tasks          -> 201 Task     (body validated with Zod)
PUT    /api/tasks/:id      -> Task         (partial fields accepted)
PATCH  /api/tasks/:id      -> Task
DELETE /api/tasks/:id      -> { "success": true }
```

A task is `{ id, title, description, status, priority, createdAt, updatedAt }`
where `status` is `todo | in_progress | done` and `priority` is
`low | medium | high`. On create, `status` defaults to `todo` and
`priority` to `medium`. Updates are partial: send only the fields you want
to change (send `"description": null` to clear a description). Unknown
fields are rejected. Invalid input returns `400` with Zod issue details,
malformed JSON returns `400`, and unknown ids or API routes return `404` —
errors are always JSON, e.g. `{ "error": "Task not found" }`.

```bash
curl -X POST http://localhost:3001/api/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Ship it","priority":"high"}'
```

## Project layout

```
src/            React client (pages, components, typed API client in src/lib/api.ts)
server/src/     Express API (routes, Zod schemas, SQLite store in db.ts)
server/test/    API integration tests
scripts/        dev runner and server bundling
data/           SQLite database file (created at runtime, gitignored)
```

## Notes

Auth is not implemented — this is a single-user local app. If you expose the
API publicly without adding auth, anyone can read and modify your tasks.
