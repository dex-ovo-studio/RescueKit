import { chromium } from "playwright-core";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createApp } from "../server/main.ts";
const cfg = JSON.parse(readFileSync("dist/runtime.json", "utf8"));
const key = randomBytes(32).toString("hex");
const server = createApp({ cfg, dbPath: ":memory:", adminKey: key });
const exe =
  process.env.BROWSER_PATH ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find(existsSync);
const b = await chromium.launch({
  executablePath: exe,
  args: ["--disable-background-networking"],
});
try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const root = "http://127.0.0.1:" + server.address().port;
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.route("**/*", (route) => {
    if (new URL(route.request().url()).origin !== root) {
      errors.push("External request");
      return route.abort();
    }
    return route.continue();
  });
  const check = async () =>
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          Array.from(document.images).every((i) => i.naturalWidth > 0),
      ),
      p.url() + " overflow or missing asset",
    );
  const snap = async (name) => {
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((x) => x.decode()));
    });
    await check();
    if (process.env.CAPTURE === "1") {
      mkdirSync("docs/screenshots", { recursive: true });
      await p.screenshot({
        path: "docs/screenshots/" + name + ".jpg",
        quality: 90,
        animations: "disabled",
      });
    }
  };
  const visit = async (hash) => {
    await p.goto(root + "/#" + hash);
    await p.waitForFunction((h) => location.hash === "#" + h, hash);
  };
  const btn = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(root);
  await p.getByRole("heading", { name: cfg.name }).waitFor();
  await snap("website");
  const hero = p.locator(".hero");
  assert.deepEqual(
    await hero.getByRole("button").allInnerTexts(),
    cfg.features.apply ? [cfg.nav.apply, cfg.nav.status] : [],
  );
  assert.equal(
    await p
      .locator("header .brand")
      .innerText()
      .then((t) => t.includes(cfg.name)),
    true,
  );
  assert.equal(
    await p.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--brand")
        .trim(),
    ),
    cfg.color,
  );
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    await check();
    if (width === 390) {
      await snap("mobile");
      await btn("菜单").click();
      await p.locator("nav").waitFor();
      await btn("菜单").click();
    }
  }
  if (cfg.features.news && cfg.news.length) {
    await p.locator("summary").first().click();
    await p.locator("details[open]").waitFor();
  }
  if (cfg.features.news && !cfg.news.length)
    await p.getByText("暂无公告", { exact: true }).waitFor();
  if (cfg.features.events && !cfg.events.length)
    await p.getByText("暂无活动", { exact: true }).waitFor();
  if (cfg.features.apply) {
    await hero
      .getByRole("button", { name: cfg.nav.status, exact: true })
      .click();
    await p.locator("[name=receipt]").waitFor();
    assert.equal(new URL(p.url()).hash, "#status");
    await visit("home");
    await hero
      .getByRole("button", { name: cfg.nav.apply, exact: true })
      .click();
    await p.locator("[name=nickname]").waitFor();
    assert.equal(new URL(p.url()).hash, "#apply");
    await p.locator("[name=nickname]").fill("山风");
    await p.locator("[name=email]").fill("wind@example.org");
    await p.locator("select").selectOption(cfg.directions[0]);
    await p.locator("[type=checkbox]").check();
    await snap("application");
    await btn("提交申请").click();
    const receipt = await p.locator("code").innerText();
    assert.match(receipt, /^[0-9a-f]{48}$/);
    const status = async (expected) => {
      await visit("status");
      await p.locator("[name=receipt]").fill(receipt);
      await btn("查询").click();
      await p.getByText(expected, { exact: true }).waitFor();
    };
    await status("待审核");
    if (cfg.features.admin) {
      for (const [i, nickname] of ["远山", "小溪", "林间"].entries()) {
        const res = await fetch(root + cfg.apiPath + "/apply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nickname,
            email: "demo" + i + "@example.org",
            direction: cfg.directions[(i + 1) % cfg.directions.length],
            consent: true,
          }),
        });
        assert.equal(res.status, 200);
      }
      await visit("admin");
      await p.locator("[name=key]").fill(key);
      await btn("进入后台").click();
      await p.locator("article").first().waitFor();
      p.on("dialog", (d) => d.accept());
      await p
        .locator("article")
        .nth(1)
        .getByRole("button", { name: "通过", exact: true })
        .click();
      await p.locator(".accepted").waitFor();
      await p
        .locator("#toast")
        .filter({ hasText: "审核结果已保存" })
        .waitFor({ state: "hidden", timeout: 6500 });
      await snap("admin");
      await p.setViewportSize({ width: 355, height: 810 });
      await check();
      await p
        .locator("article")
        .last()
        .getByRole("button", { name: "通过", exact: true })
        .click();
      await p.locator(".accepted").nth(1).waitFor();
      await btn("退出").click();
      await status("已通过");
    }
  } else {
    assert.equal(
      await p.locator('a[href="#apply"],a[href="#admin"]').count(),
      0,
    );
    await visit("apply");
    await p.getByRole("heading", { name: cfg.name }).waitFor();
    assert.equal(await p.locator("form").count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Browser OK:",
    b.version(),
    "5 responsive home widths;",
    cfg.features.apply ? "application enabled;" : "information-only;",
    "no external requests",
  );
} finally {
  await b.close();
  server.close();
}
