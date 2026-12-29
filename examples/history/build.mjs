// Separate, local builds. Never read the deployment config or copy a directory wholesale.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const base = dirname(fileURLToPath(import.meta.url));
const root = join(base, "../..");
const target = process.argv[2] ?? "all";
if (!["all", "website", "miniprogram"].includes(target))
  throw new Error("Expected website or miniprogram");
const media = ["mark.png", "training.jpg", "ridge.jpg"];
const notices = ["LICENSE", "NOTICE", "THIRD_PARTY_NOTICES.txt"];
const demo = JSON.parse(readFileSync(join(base, "sample.json"), "utf8"));
const dest = join(root, "dist/history");
function copy(dir, from, files) {
  for (const f of files) {
    const to = join(dir, f);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(from, f), to);
  }
}

if (target !== "miniprogram") {
  const web = join(dest, "website");
  copy(web, join(base, "website"), ["index.html", "home.css"]);
  copy(web, join(root, "configs/media"), media);
  copy(web, root, notices);
  const { build } = await import("esbuild");
  await build({
    entryPoints: [join(base, "website/home.tsx")],
    outfile: join(web, "home.js"),
    jsx: "automatic",
    bundle: true,
    minify: true,
    legalComments: "external",
    target: "es2020",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  console.log("Open dist/history/website/index.html");
}
if (target !== "website") {
  const mini = join(dest, "miniprogram");
  copy(mini, join(base, "miniprogram"), [
    "app.js",
    "app.json",
    "app.wxss",
    "project.config.json",
    "parts/events.wxml",
    "pages/home/index.js",
    "pages/home/index.wxml",
    "pages/home/index.wxss",
  ]);
  copy(join(mini, "assets"), join(root, "configs/media"), media);
  copy(dest, root, notices);
  writeFileSync(
    join(mini, "sample.js"),
    "module.exports = " + JSON.stringify(demo, null, 2) + ";\n",
  );
  console.log("Import dist/history/miniprogram as a separate visitor project");
}
