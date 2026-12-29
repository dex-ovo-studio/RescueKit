// Local demo only. Never read production credentials or write applications to disk.
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createApp } from "../server/main.ts";
const cfg = JSON.parse(readFileSync("dist/runtime.json", "utf8"));
if (!cfg.demo) throw Error("The demo launcher requires demo=true");
const adminKey = randomBytes(24).toString("hex");
const server = createApp({ cfg, adminKey, dbPath: ":memory:" });
server.listen(0, "127.0.0.1", () => {
  const base = "http://127.0.0.1:" + server.address().port + "/";
  console.log("RescueKit · local, in-memory demo\n" + base);
  console.log(
    "Use fictional names and volunteer@example.org. Stop with Ctrl+C.",
  );
  if (cfg.features.apply && cfg.features.admin && process.stdout.isTTY) {
    console.log("Review: " + base + "#admin\nTemporary demo key: " + adminKey);
  }
});
