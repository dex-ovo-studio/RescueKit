// Build a separate fixture. Never edit the user's brand file or production output.
import {
  mkdtempSync,
  copyFileSync,
  cpSync,
  readFileSync as read,
  writeFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { execFileSync as run } from "node:child_process";
import { resolve, join } from "node:path";
import assert from "node:assert/strict";
import { config } from "../tools/config.mjs";
const dir = mkdtempSync(resolve(".test-brand-"));
try {
  for (const item of [
    "apps",
    "configs",
    "tools",
    "server",
    "tests",
    "package.json",
    "tsconfig.json",
    "LICENSE",
    "NOTICE",
    "THIRD_PARTY_NOTICES.txt",
  ])
    cpSync(item, join(dir, item), { recursive: true });
  symlinkSync(
    resolve("node_modules"),
    join(dir, "node_modules"),
    process.platform === "win32" ? "junction" : "dir",
  );
  const cfg = config();
  Object.assign(cfg, {
    name: "溪谷志愿社",
    english: "VALLEY VOLUNTEERS",
    logo: "club.png",
    color: "#016458",
    motto: "从身边的小事做起",
    contact: "club@example.org",
    apiPath: "/volunteer",
    events: [],
    news: [],
    miniOrigin: "",
    demo: true,
  });
  Object.assign(cfg.nav, {
    about: "关于志愿社",
    apply: "报名志愿服务",
    status: "查看申请结果",
  });
  Object.assign(cfg.features, {
    apply: false,
    admin: false,
    about: true,
    news: true,
    events: true,
  });
  copyFileSync("docs/rescuekit.png", join(dir, "configs/media/club.png"));
  writeFileSync(join(dir, "configs/brand.json"), JSON.stringify(cfg));
  const options = {
    cwd: dir,
    stdio: "inherit",
    env: { ...process.env, CAPTURE: "0" },
  };
  run(process.execPath, ["tools/build.mjs"], options);
  const load = (f) => read(join(dir, "dist", f), "utf8");
  assert.deepEqual(JSON.parse(load("runtime.json")), cfg);
  assert.ok(load("website/theme.css").includes(cfg.color));
  assert.ok(load("miniprogram/brand.js").includes(cfg.name));
  assert.ok(load("miniprogram/app.wxss").includes(cfg.color));
  assert.ok(
    read(join(dir, "dist/website/mark.png")).equals(
      read(join(dir, "configs/media/club.png")),
    ),
  );
  assert.ok(
    read(join(dir, "dist/miniprogram/assets/mark.png")).equals(
      read("docs/rescuekit.png"),
    ),
  );
  run(process.execPath, ["tests/browser.mjs"], options);
  cfg.features.apply = true;
  writeFileSync(join(dir, "configs/brand.json"), JSON.stringify(cfg));
  run(process.execPath, ["tools/build.mjs", "web"], options);
  run(process.execPath, ["tests/browser.mjs"], options);
  console.log("Rebrand, empty feeds and both intake modes OK");
} finally {
  // This unique directory is created by this test. The modules junction is never traversed.
  rmSync(dir, { force: true, recursive: true, maxRetries: 3 });
}
