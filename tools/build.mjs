import { build } from "esbuild";
import { cpSync,readFileSync,mkdirSync,writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
execFileSync(
  process.execPath,
  ["node_modules/typescript/bin/tsc", "--noEmit"],
  { stdio: "inherit" },
);
await build({
  entryPoints: ["apps/website/app.tsx"],
  bundle: true,
  minify: true,
  target: "es2020",
  outfile: "dist/website/app.js",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});
