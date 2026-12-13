// Bundle the Express server to dist/server/index.mjs with esbuild.
// node:sqlite and other node: builtins stay external automatically.
import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

await build({
  entryPoints: [path.join(root, "server/src/index.ts")],
  platform: "node",
  bundle: true,
  format: "esm",
  outfile: path.join(root, "dist/server/index.mjs"),
  logLevel: "info",
  // pino-pretty is only loaded in development via a worker transport;
  // keep it external so production doesn't need it.
  external: ["pino-pretty"],
  banner: {
    js: "import { createRequire as __cr } from 'node:module'; globalThis.require = __cr(import.meta.url);",
  },
});
