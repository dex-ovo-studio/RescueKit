import { cpSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { config } from "./config.mjs";
import { prepareAcknowledgments } from "./acknowledgments.mjs";
import { prepareClips } from "./hero.mjs";
const cfg = config();
const variant = process.argv[2] || "all";
if (!["web", "mini", "all"].includes(variant))
  throw Error("Unknown build target");
function media(dir, images = cfg) {
  mkdirSync(dir, { recursive: true });
  for (const [name, file] of [
    ["mark.png", cfg.logo],
    ["ridge.jpg", images.hero],
    ["training.jpg", images.teamImage],
  ]) {
    const data = readFileSync("configs/media/" + file);
    if (
      name.endsWith("png")
        ? data.readUInt32BE(0) !== 0x89504e47
        : data.readUInt16BE(0) !== 0xffd8
    )
      throw Error("Invalid media " + file);
    writeFileSync(dir + "/" + name, data);
  }
}
if (variant !== "mini") {
  const clips = prepareClips(cfg.heroVideo);
  const thanks = prepareAcknowledgments();
  execFileSync(
    process.execPath,
    ["node_modules/typescript/bin/tsc", "--noEmit"],
    { stdio: "inherit" },
  );
  const { build } = await import("esbuild");
  await build({
    entryPoints: ["apps/website/app.tsx"],
    bundle: true,
    external: ["/ridge.jpg"],
    minify: true,
    legalComments: "external",
    target: "es2020",
    outfile: "dist/website/app.js",
    jsx: "automatic",
    define: {
      __ACKNOWLEDGMENTS__: JSON.stringify(thanks.directory),
      "process.env.NODE_ENV": '"production"',
    },
  });
  media("dist/website", cfg.webImages);
  clips("dist/website");
  thanks.write("dist/website");
  // Encode text for the initial document, before the client reads the route.
  const template = readFileSync("apps/website/index.html", "utf8").split(
    "{{brandName}}",
  );
  if (template.length !== 2)
    throw Error("Expected one website title placeholder");
  const title = cfg.name
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  writeFileSync("dist/website/index.html", template.join(title));
  for (const file of ["LICENSE", "NOTICE", "THIRD_PARTY_NOTICES.txt"]) {
    cpSync(file, "dist/website/" + file);
  }
  writeFileSync("dist/website/theme.css", ":root{--brand:" + cfg.color + "}");
  writeFileSync("dist/runtime.json", JSON.stringify(cfg));
}
if (variant !== "web") {
  const { buildMini } = await import("./mini.mjs");
  const { heroVideo, webImages, ...mobile } = cfg;
  buildMini(mobile, media);
}
