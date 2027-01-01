// Local demo only. Never read production credentials or write applications to disk.
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createApp } from "../server/main.ts";

// Do not advertise a working URL when only part of the website was copied.
function loadDemo() {
  let config;
  try {
    config = JSON.parse(readFileSync("dist/runtime.json", "utf8"));
    if (
      typeof config?.demo !== "boolean" ||
      typeof config.features?.apply !== "boolean" ||
      typeof config.features?.admin !== "boolean" ||
      typeof config.apiPath !== "string" ||
      !config.apiPath.startsWith("/")
    )
      throw Error("Invalid runtime");
    for (const name of ["index.html", "app.js", "app.css", "theme.css"]) {
      if (!readFileSync("dist/website/" + name, "utf8").trim())
        throw Error("Empty asset");
    }
  } catch {
    console.error(
      "RescueKit demo: missing or incomplete website build. " +
        "From the source root, run pnpm install --frozen-lockfile and pnpm run build:web. " +
        "For a prebuilt demo, extract the complete website archive into a new folder.",
    );
    return;
  }
  if (!config.demo) {
    console.error(
      "The demo launcher requires demo=true. Use a separate demo build.",
    );
    return;
  }
  return config;
}

const cfg = loadDemo();
if (!cfg) process.exitCode = 1;
else {
  const adminKey = randomBytes(24).toString("hex");
  const server = createApp({ cfg, adminKey, dbPath: ":memory:" });
  server.listen(0, "127.0.0.1", () => {
    const base = "http://127.0.0.1:" + server.address().port + "/";
    console.log("RescueKit · local, in-memory demo\n" + base);
    console.log(
      "Use fictional names and volunteer@example.org. Stop with Ctrl+C.",
    );
    if (cfg.features.apply && cfg.features.admin) {
      if (!process.stdout.isTTY) {
        console.log(
          "To see the temporary reviewer key, start the demo in a private interactive terminal.",
        );
        return;
      }
      console.log(
        "Review: " + base + "#admin\nTemporary demo key: " + adminKey,
      );
    }
  });
}
