// Run the API (tsx watch) and the Vite dev server together.
// Ctrl+C stops both; if either exits, the other is stopped too.
import { spawn } from "node:child_process";

const port = process.env.PORT ?? "3001";
const env = { ...process.env, PORT: port, NODE_ENV: process.env.NODE_ENV ?? "development" };

const children = [
  spawn("npx", ["tsx", "watch", "server/src/index.ts"], {
    stdio: "inherit",
    env,
    shell: process.platform === "win32",
  }),
  spawn("npx", ["vite"], {
    stdio: "inherit",
    env,
    shell: process.platform === "win32",
  }),
];

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill("SIGTERM");
  process.exit(code);
}

for (const child of children) {
  child.on("exit", (code) => stop(code ?? 0));
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
