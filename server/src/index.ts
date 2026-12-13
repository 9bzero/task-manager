import { createApp } from "./app";
import { openDefaultStore } from "./db";
import { logger } from "./lib/logger";

const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error(`Invalid PORT value: "${process.env.PORT}"`);
}

const app = createApp(openDefaultStore());

app.listen(port, () => {
  logger.info({ port }, "Server listening");
});
