import { execFileSync } from "node:child_process";
import { readFileSync as read } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

// Compiler output is evaluated locally. Expose only page trees and their CSS.
export function compileMini() {
  const root = "dist/miniprogram",
    dir = process.env.WX_COMPILER_DIR || "";
  const pages = JSON.parse(read(root + "/app.json")).pages;
  const command = (cmd, args) =>
    execFileSync(join(dir, cmd + (process.platform === "win32" ? ".exe" : "")), args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 4 * 1024 * 1024,
    });
  const ctx = { console, window: {} };
  vm.runInNewContext(command("wcc", [...pages.map((f) => "./" + f + ".wxml"), "./parts/events.wxml"]), ctx);
  // WCC checks arrays against its own realm. Host arrays lose picker options.
  const parse = vm.runInContext("JSON.parse", ctx);
  const css = (f) => command("wcsc", ["./" + f + ".wxss"]).replaceAll("%%HERESUFFIX%%", "");
  return {
    common: css("app"),
    compiled: new Map(pages.map((p) => [p, css(p)])),
    draw: (base, data) => ctx.$gwx("./" + base + ".wxml")(parse(JSON.stringify(data))),
  };
}
