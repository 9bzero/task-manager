import express, {
  type ErrorRequestHandler,
  type Express,
} from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { TaskStore } from "./db";
import { createRouter } from "./routes";
import { logger } from "./lib/logger";

export function createApp(store: TaskStore): Express {
  const app: Express = express();
  app.disable("x-powered-by");

  app.use(
    pinoHttp({
      logger,
      serializers: {
        req(req) {
          return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
        },
        res(res) {
          return { statusCode: res.statusCode };
        },
      },
    }),
  );
  app.use(cors());
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true }));

  app.use("/api", createRouter(store));
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // In production the same process serves the built React client
  // (dist/public, next to dist/server). In development Vite serves it
  // and proxies /api here instead.
  if (process.env.NODE_ENV === "production") {
    const publicDir = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "../public",
    );
    if (existsSync(publicDir)) {
      app.use(express.static(publicDir));
      app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
        res.sendFile(path.join(publicDir, "index.html"), { dotfiles: "allow" });
      });
    }
  }

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    const status =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: unknown }).status)
        : NaN;
    if (status === 400) {
      res.status(400).json({ error: "Invalid JSON" });
      return;
    }
    if (status === 404) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    if (status === 413) {
      res.status(413).json({ error: "Request body too large" });
      return;
    }
    logger.error({ err }, "Unhandled request error");
    res.status(500).json({ error: "Internal server error" });
  };
  app.use(errorHandler);

  return app;
}
