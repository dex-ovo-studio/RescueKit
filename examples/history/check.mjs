import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import { chromium } from "playwright-core";

const root = resolve("dist/history");
const mini = join(root, "miniprogram");
const read = (file) => readFileSync(join(mini, file), "utf8");
const data = JSON.parse(readFileSync("examples/history/sample.json", "utf8"));
assert.equal(JSON.parse(read("project.config.json")).appid, "touristappid");
const sample = { exports: {} };
vm.runInNewContext(read("sample.js"), { module: sample });
assert.deepEqual(JSON.parse(JSON.stringify(sample.exports)), data);

let page;
const modals = [];
vm.runInNewContext(read("pages/home/index.js"), {
  require(specifier) {
    assert.equal(specifier, "../../sample");
    return sample.exports;
  },
  wx: { showModal: (modal) => modals.push(modal) },
  Page(controller) {
    page = controller;
    page.setData = (patch) => Object.assign(page.data, patch);
  },
});
page.slideChange({ detail: { current: 1 } });
assert.equal(page.data.slide, 1);
for (const [view, row] of [
  ["story", data.stories[1]],
  ["event", data.events[0]],
  ["message", data.latest],
  ...data.quick.map((row) => [row.id, row]),
]) {
  page.open({ currentTarget: { dataset: { view, key: row.id } } });
  assert.equal(modals.pop().content, row.detail);
}
if (process.env.WX_COMPILER_DIR) {
  const compile = (name, paths) =>
    execFileSync(
      join(
        process.env.WX_COMPILER_DIR,
        name + (process.platform === "win32" ? ".exe" : ""),
      ),
      paths,
      { cwd: mini, encoding: "utf8" },
    );
  const ctx = { console, window: {} };
  vm.runInNewContext(
    compile("wcc", ["./pages/home/index.wxml", "./parts/events.wxml"]),
    ctx,
  );
  const view = ctx.$gwx("./pages/home/index.wxml")(page.data);
  assert.equal(view.tag, "wx-page");
  const tree = JSON.stringify(view);
  for (const value of [
    data.name,
    data.events[0].name,
    data.latest.title,
    data.stories[1].title,
  ])
    assert.ok(tree.includes(value), value);
  for (const file of ["./app.wxss", "./pages/home/index.wxss"])
    assert.ok(compile("wcsc", [file]).trim());
  console.log(
    "Official WCC/WCSC compiled the archived page and event include.",
  );
} else
  console.log(
    "WX_COMPILER_DIR is unset. Skipping official WeChat compilation.",
  );

const browser = await chromium.launch({
  executablePath:
    process.env.BROWSER_PATH ||
    [
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ].find(existsSync),
});
try {
  const tab = await browser.newPage({ offline: true });
  tab.setDefaultTimeout(4000);
  const issues = [];
  tab.on("pageerror", (e) => issues.push(e.message));
  tab.on("request", (r) => {
    if (!r.url().startsWith("file:")) issues.push(new URL(r.url()).protocol);
  });
  await tab.goto(pathToFileURL(join(root, "website/index.html")).href);
  await tab.getByRole("heading", { name: data.name }).waitFor();
  for (const width of [320, 390, 768, 1440]) {
    await tab.setViewportSize({ width, height: 760 });
    await tab.evaluate(() =>
      Promise.all(Array.from(document.images, (i) => i.decode())),
    );
    assert.ok(
      await tab.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "overflow at " + width,
    );
  }
  assert.equal(await tab.locator("form,input,iframe").count(), 0);
  await tab.getByRole("button", { name: "查看步骤" }).click();
  assert.ok(
    await tab
      .locator("#steps")
      .evaluate((el) => el.getBoundingClientRect().top < innerHeight),
  );
  assert.deepEqual(issues, []);
  console.log(
    "Offline layout, media, recruitment steps, local stories and events passed.",
  );
} finally {
  await browser.close();
}
