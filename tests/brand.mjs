// Build a separate fixture. Never edit the user's brand file or production output.
import {
  mkdtempSync,
  copyFileSync,
  existsSync,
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
  const optional = "configs/acknowledgments.local.json";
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
    cpSync(item, join(dir, item), {
      recursive: true,
      filter: (path) => resolve(path) !== resolve(optional),
    });
  symlinkSync(
    resolve("node_modules"),
    join(dir, "node_modules"),
    process.platform === "win32" ? "junction" : "dir",
  );
  const cfg = config();
  delete cfg.webImages;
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
  const input = join(dir, optional);
  writeFileSync(
    input,
    JSON.stringify({
      label: "伙伴计划",
      note: "感谢各位一起完善社区地图。",
      projects: [
        {
          id: "spring",
          round: "春季",
          title: "社区读图",
          aliases: [
            "<Sample & Fern>",
            "SampleCedar".repeat(5),
            ...Array.from({ length: 14 }, (_, i) => "Tree " + i),
          ],
        },
        { id: "autumn", round: "秋季", title: "公园导览", aliases: [] },
      ],
    }),
  );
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
  assert.match(load("website/acknowledgments.json"), /SampleCedar/);
  for (const file of ["runtime.json", "website/app.js", "miniprogram/brand.js"])
    assert.doesNotMatch(load(file), /SampleCedar/);
  assert.equal(
    existsSync(join(dir, "dist/miniprogram/acknowledgments.json")),
    false,
  );
  run(process.execPath, ["tests/browser.mjs"], {
    ...options,
    env: { ...options.env, CHECK_PUBLIC_PROJECTS: "fixture" },
  });
  rmSync(input);
  const testWebsite = () => {
    writeFileSync(join(dir, "configs/brand.json"), JSON.stringify(cfg));
    run(process.execPath, ["tools/build.mjs", "web"], options);
    assert.equal(
      existsSync(join(dir, "dist/website/acknowledgments.json")),
      false,
    );
    run(process.execPath, ["tests/browser.mjs"], options);
  };
  cfg.features.apply = true;
  testWebsite();
  // A hidden feed can still contain data. It must not leak into the shortcuts.
  cfg.features.news = false;
  cfg.features.apply = false;
  cfg.news = [
    { id: "team", title: "示例公告", date: "2027-01-02", detail: "内容示例" },
  ];
  cfg.nav.events = "近期活动";
  cfg.events = [
    {
      id: "team",
      month: "01",
      day: "02",
      time: "10:00",
      name: "溪谷志愿社新伙伴见面会与周末社区读图体验活动",
      place: "活动室",
      status: "开放日",
      detail: "与新伙伴一起认识地图符号。",
    },
  ];
  testWebsite();
  // Both feeds can use the same numeric string. Scope links to their own feed.
  cfg.features.news = true;
  cfg.news[0].id = cfg.events[0].id = "0";
  cfg.news.push({ ...cfg.news[0], id: "001-A_b", title: "往期公告" });
  testWebsite();
  // The remaining column must fill the row even when its list is empty.
  cfg.features.events = false;
  cfg.features.contact = false;
  cfg.nav.news = "社区公告";
  cfg.news[0].title = "周末社区志愿者交流会及下月服务方向说明会安排";
  cfg.news[0].detail =
    "请在交流会上了解各小组的日常活动，选出感兴趣的志愿服务方向。".repeat(20) +
    "阅读资料编号 " +
    "ABC".repeat(48) +
    " <示例>";
  testWebsite();
  cfg.news = [];
  cfg.features.about = false;
  // Exercise literal entity text, a closing tag and a replacement token.
  cfg.name = "Oak &amp; </title> $&";
  testWebsite();
  assert.ok(
    load("website/index.html").includes(
      "<title>Oak &amp;amp; &lt;/title&gt; $&amp;</title>",
    ),
  );
  console.log(
    "Rebrand, single feeds, stale links, scoped IDs and both intake modes OK",
  );
} finally {
  // This unique directory is created by this test. The modules junction is never traversed.
  rmSync(dir, { force: true, recursive: true, maxRetries: 3 });
}
