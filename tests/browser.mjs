import { chromium } from "playwright-core";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createApp } from "../server/main.ts";
import { checkContinuity } from "./web-continuity.mjs";
import { checkApplicants } from "./web-applicants.mjs";
import { checkReceiptLookup } from "./web-lookup.mjs";
import { checkSubmission } from "./web-submission.mjs";
import { checkCover } from "./cover-contrast.mjs";
import { checkAcknowledgments } from "./web-acknowledgments.mjs";
import { checkReading } from "./web-reading.mjs";
import { checkFooter } from "./web-footer.mjs";
import { checkReviewVisit } from "./web-review.mjs";
import { watchResources } from "./web-resources.mjs";

async function checkContrast(scope, selector, expected) {
  const ratios = await scope
    .locator(selector + ":visible")
    .evaluateAll((labels) => {
      // Composite the solid backgrounds, including transparent list elements.
      const ctx = new OffscreenCanvas(1, 1).getContext("2d", {
        willReadFrequently: true,
      });
      const paint = (color) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
      };
      const luminance = () => {
        const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (v) => {
          const x = v / 255;
          return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        });
        return 0.05 + 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return labels.map((label) => {
        const layers = [];
        for (let el = label; el; el = el.parentElement)
          layers.push(getComputedStyle(el).backgroundColor);
        paint("white");
        layers.reverse().forEach(paint);
        const bg = luminance();
        const pseudo = label.matches(":placeholder-shown")
          ? "::placeholder"
          : null;
        paint(getComputedStyle(label, pseudo).color);
        const fg = luminance();
        return Math.max(bg / fg, fg / bg);
      });
    });
  if (expected) assert.equal(ratios.length, expected);
  else assert.ok(ratios.length);
  for (const ratio of ratios)
    assert.ok(ratio >= 4.5, "Applicant text contrast " + ratio.toFixed(2));
}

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
  const ready = watchResources(p, root, errors);
  const localOnly = (route) => {
    if (new URL(route.request().url()).origin !== root) {
      errors.push("External request");
      return route.abort();
    }
    return route.continue();
  };
  await p.route("**/*", localOnly);
  // Read the title straight from the served document, before an app can replace it.
  const initial = await b.newPage({
    locale: "en-US",
    javaScriptEnabled: false,
  });
  try {
    await initial.route("**/*", localOnly);
    await initial.goto(root);
    assert.equal(await initial.locator("head > title").textContent(), cfg.name);
    assert.equal(await initial.title(), cfg.name);
  } finally {
    await initial.close();
  }
  const check = async () => {
    await ready();
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          Array.from(document.images).every((i) => i.naturalWidth > 0),
      ),
      "Viewport overflow or missing asset",
    );
  };
  const snap = async (name) => {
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
  assert.equal(await p.title(), cfg.name);
  if (!cfg.heroVideo) {
    assert.equal(await p.locator(".hero video, .heroPlayback").count(), 0);
    assert.equal(
      await p.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .some((entry) => /\/intro-(wide|portrait)\./.test(entry.name)),
      ),
      false,
    );
  }
  await snap("website");
  const hero = p.locator(".hero");
  const homeReady = async () => {
    await hero.waitFor();
    await ready();
  };
  assert.deepEqual(
    await hero.locator(".buttons button strong").allInnerTexts(),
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
  const services = hero.locator(".serviceItems");
  const labels = ["about", "apply", "status", "contact"].filter(
    (id) => cfg.features[id === "status" ? "apply" : id],
  );
  assert.deepEqual(
    await services.locator("strong").allInnerTexts(),
    labels.map((id) => cfg.nav[id]),
  );
  assert.equal(await services.count(), Number(labels.length > 0));
  const firstService = cfg.heroVideo
    ? ".heroPlayback"
    : labels.length
      ? ".serviceItems > :first-child"
      : null;
  for (const id of ["about", "contact"]) {
    const link = services.locator('a[href="#' + id + '"]');
    assert.equal(await link.count(), Number(cfg.features[id]));
    if (!cfg.features[id]) continue;
    await link.press("Enter");
    await p.locator("#" + id + " h2:focus").waitFor();
    assert.equal(new URL(p.url()).hash, "#" + id);
    await visit("home");
    await homeReady();
  }

  const feeds = ["news", "events"].filter((id) => cfg.features[id]);
  const columns = p.locator(".updates > .cols > :is(#news, #events)");
  const join = p.locator("#join");
  const steps = join.locator("ol.joinSteps > li.step");
  assert.equal(await join.count(), Number(cfg.features.apply));
  if (cfg.features.apply) {
    assert.equal(await steps.count(), 3);
    const actions = join.locator(".joinActions a");
    assert.equal(await actions.count(), 2);
    for (const route of ["apply", "status"]) {
      const link = join.locator('.joinActions a[href="#' + route + '"]');
      assert.equal((await link.textContent()).trim(), cfg.nav[route]);
    }
  } else {
    assert.equal(await p.locator('a[href="#join"]').count(), 0);
  }
  for (const width of [320, 390, 640, 641, 768, 900, 901, 960, 1024, 1440]) {
    await p.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    await check();
    if (width === 320 || width === 1440) {
      const boxes = await columns.evaluateAll((els) =>
        els.map((el) => {
          const { left, right, width } = el.getBoundingClientRect();
          const unused = el.parentElement.clientWidth - width;
          return { id: el.id, left, right, unused };
        }),
      );
      assert.deepEqual(
        boxes.map((box) => box.id),
        feeds,
      );
      if (width === 1440 && boxes.length === 2)
        assert.ok(
          boxes[0].right <= boxes[1].left,
          "Desktop feeds must sit side by side",
        );
      else
        for (const box of boxes)
          assert.ok(
            Math.abs(box.unused) <= 1,
            box.id + " must fill the row at " + width,
          );
      if (cfg.features.apply) await checkContrast(steps, ":is(b, small)", 6);
    }
    if (labels.length) {
      const items = await services.locator(":scope > *").evaluateAll((nodes) =>
        nodes.map((el) => {
          const { width, height, top, left, right, bottom } =
            el.getBoundingClientRect();
          return {
            width,
            height,
            top,
            left,
            right,
            bottom,
            fit: el.scrollWidth <= el.clientWidth + 1,
          };
        }),
      );
      for (const [i, a] of items.entries()) {
        assert.ok(
          a.height >= 44 && a.width >= 44 && a.fit,
          "Service target must fit at " + width,
        );
        for (const b of items.slice(i + 1))
          assert.ok(
            a.right <= b.left + 1 || a.bottom <= b.top + 1,
            "Service overlap at " + width,
          );
      }
    }
    if (!cfg.heroVideo && [320, 390, 640, 641, 960, 1440].includes(width))
      await checkCover(p);
    if (width === 390) {
      await snap("mobile");
      await btn("菜单").click();
      await p.locator("nav").waitFor();
      await btn("菜单").click();
    }
  }
  // Keep keyboard focus out of the navigation overlay once it is dismissed.
  const press = (name) => p.keyboard.press(name);
  const focused = (selector) =>
    p.evaluate((s) => document.activeElement.matches(s), selector);
  const menu = btn("菜单");
  const nav = p.locator("nav");
  await p.setViewportSize({ width: 844, height: 390 });
  await menu.focus();
  await press("Enter");
  await nav.waitFor();
  await press("Tab");
  assert.ok(await focused("nav a"));
  await press("Escape");
  await nav.waitFor({ state: "hidden" });
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  assert.ok(await focused("button.mobile"));
  await press("Enter");
  await nav.locator("a").last().focus();
  await press("Tab");
  await nav.waitFor({ state: "hidden" });
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  if (firstService) {
    assert.ok(await focused(firstService));
    assert.ok(
      await p.evaluate(() => {
        const button = document.activeElement;
        const box = button.getBoundingClientRect();
        return button.contains(
          document.elementFromPoint(
            box.x + box.width / 2,
            box.y + box.height / 2,
          ),
        );
      }),
      "The menu must not cover the next keyboard target",
    );
  }
  await menu.focus();
  await press("Enter");
  await press("Shift+Tab");
  assert.ok(await focused("header .brand"));
  await nav.waitFor({ state: "hidden" });
  assert.equal(await menu.getAttribute("aria-expanded"), "false");

  await menu.click();
  await nav.waitFor();
  await p.locator(".bar").click();
  await nav.waitFor({ state: "hidden" });

  await menu.click();
  await nav.waitFor();
  await p.setViewportSize({ width: 1024, height: 768 });
  await p.waitForFunction(() => !document.querySelector("nav.open"));
  await p.setViewportSize({ width: 390, height: 844 });
  await nav.waitFor({ state: "hidden" });

  const lookup = nav.locator('[href="#status"]');
  if (cfg.features.apply) {
    for (const width of [320, 901]) {
      await p.setViewportSize({ width, height: 740 });
      if (width === 320) await menu.click();
      assert.equal(await lookup.innerText(), cfg.nav.status);
      await lookup.press("Enter");
      await p.locator("[name=receipt]").waitFor();
      if (width === 320) await nav.waitFor({ state: "hidden" });
      assert.equal(await lookup.getAttribute("aria-current"), "page");
      assert.ok(await focused("main"));
      await press("Tab");
      assert.ok(await focused("[name=receipt]"));
      await p.locator("[name=receipt]").fill("demo");
      if (width === 320) await menu.click();
      await lookup.press("Enter");
      assert.ok(await focused("main"));
      assert.equal(await p.locator("[name=receipt]").inputValue(), "demo");
      await visit("home");
      await homeReady();
    }
  } else {
    assert.equal(await lookup.count(), 0);
    await visit("status");
    await homeReady();
    assert.equal(
      await p.locator("form, .applicantPage, .joinActions").count(),
      0,
    );
  }

  const headingInView = async (id) => {
    const heading = p.locator("#" + id + " h2:focus");
    await heading.waitFor();
    assert.ok(
      await heading.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return box.top >= 0 && box.bottom <= innerHeight;
      }),
      "Focused heading must be visible: " + id,
    );
  };
  for (const width of [320, 1440]) {
    await p.setViewportSize({ width, height: 740 });
    if (cfg.features.apply) {
      for (const [route, field] of [
        ["apply", "nickname"],
        ["status", "receipt"],
      ]) {
        if (route === "apply" && cfg.features.about)
          await p.locator('main a[href="#join"]').click();
        else await visit("join");
        await headingInView("join");
        await ready();
        assert.equal(new URL(p.url()).hash, "#join");
        await press("Tab");
        if (route === "status") await press("Tab");
        assert.ok(await focused('.joinActions a[href="#' + route + '"]'));
        await press("Enter");
        await p.locator("main:focus [name=" + field + "]").waitFor();
        assert.equal(new URL(p.url()).hash, "#" + route);
      }
    }
    // Return from lookup, then move between sections without leaving home.
    for (const id of feeds) {
      if (width === 320) await menu.click();
      await nav.locator('a[href="#' + id + '"]').press("Enter");
      if (width === 320) await nav.waitFor({ state: "hidden" });
      await headingInView(id);
      assert.equal(new URL(p.url()).hash, "#" + id);
    }
    await visit("home");
    await homeReady();
  }

  // Fragment input never supplies title text. Disabled sections keep the home title.
  for (const id of [
    "about",
    "contact",
    "apply",
    "status",
    "join",
    "unknown-token",
  ]) {
    await visit(id);
    const enabled =
      cfg.features[id === "join" || id === "status" ? "apply" : id];
    const label = id === "join" ? "志愿者招募" : cfg.nav[id];
    const title = enabled ? label + " · " + cfg.name : cfg.name;
    await p.waitForFunction((expected) => document.title === expected, title);
  }
  await visit("home");
  await homeReady();

  // Headlines and legacy summary bookmarks address the same item.
  for (const section of ["news", "events"]) {
    const first = cfg.features[section] && cfg[section][0];
    const link = p.locator(`.headlines a[href^="#${section}/"]`);
    assert.equal(await link.count(), first ? 1 : 0);
    // A bare bookmark still names an empty section, but never a disabled one.
    if (!first) {
      const enabled = cfg.features[section];
      for (const width of [320, 1440]) {
        await p.setViewportSize({ width, height: 740 });
        await p.goto("about:blank");
        await visit(section);
        await homeReady();
        assert.deepEqual(
          await nav
            .locator('[aria-current="page"]')
            .evaluateAll((links) => links.map((a) => a.hash)),
          [enabled ? "#" + section : "#home"],
        );
        assert.equal(
          await p.title(),
          enabled ? cfg.nav[section] + " · " + cfg.name : cfg.name,
        );
        if (enabled) await p.locator("#" + section + " > p").waitFor();
        else {
          assert.equal(await p.locator("#" + section).count(), 0);
          assert.equal(await p.evaluate(() => scrollY), 0);
        }
      }
    }
    // An old bookmark can still have a valid ID in a disabled feed.
    let missing = "removed";
    while (cfg[section].some((item) => item.id === missing)) missing += "_";
    const stale = cfg.features[section]
      ? missing
      : (cfg[section][0]?.id ?? missing);
    await p.goto("about:blank");
    await visit(section + "/" + stale);
    await homeReady();
    assert.equal(
      await nav.locator("[aria-current]").getAttribute("href"),
      first ? "#" + section : "#home",
    );
    if (first) await headingInView(section);
    else assert.equal(await p.evaluate(() => scrollY), 0);
    assert.equal(await p.locator("details[open]").count(), 0);
    if (cfg.features[section]) {
      // The plain section link still reaches an enabled, empty feed.
      await visit(section);
      await nav
        .locator(`[href="#${section}"][aria-current]`)
        .waitFor({ state: "attached" });
      await p.waitForFunction(
        (id) =>
          document.getElementById(id).getBoundingClientRect().top < innerHeight,
        section,
      );
    }
    if (!first) continue;
    const id = section + "/" + first.id;
    const article = p.locator(`details[id="${id}"]`);
    const opened = async () => {
      await article.locator("p").waitFor();
      assert.equal(new URL(p.url()).hash, "#" + id);
      assert.ok(await focused(`details[id="${id}"] summary`));
      assert.equal(
        await nav.locator("[aria-current]").innerText(),
        cfg.nav[section],
      );
      await check();
    };
    assert.equal(await link.locator("strong").innerText(), cfg.nav[section]);
    assert.equal(await link.getAttribute("href"), "#" + id + "/read");
    assert.equal(
      await link.locator("span").innerText(),
      first.title ?? first.name,
    );
    await p.setViewportSize({ width: 320, height: 740 });
    await visit(id);
    await opened();
    await press("Enter");
    await article.locator("p").waitFor({ state: "hidden" });
    await article.locator("summary").click();
    await opened();
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.reload();
    await opened();
    // Older shared links must not start opening the new first item after a reorder.
    const next = cfg[section][1];
    if (next) {
      await visit(section + "/" + next.id);
      await p
        .locator(`details[id="${section}/${next.id}"][open] summary:focus`)
        .waitFor();
      await ready();
    }
    await p.goto("about:blank");
    await p.goto(root);
    await homeReady();
  }
  await checkReading(p, root, cfg, ready);
  await p.setViewportSize({ width: 390, height: 844 });

  const skip = async (route, next) => {
    await p.goto("about:blank");
    await p.goto(root + "/" + (route ? "#" + route : ""));
    await p.locator("main").waitFor();
    await ready();
    const initialUrl = p.url();
    await press("Tab");
    assert.ok(await focused('a[href="#main-content"]'));
    assert.ok(
      await p.evaluate(
        () => document.activeElement.getBoundingClientRect().top >= 0,
      ),
    );
    await press("Enter");
    assert.equal(p.url(), initialUrl);
    assert.ok(await focused("main"));
    if (next) {
      await press("Tab");
      assert.ok(await focused(next));
    }
  };
  if (cfg.features.apply) {
    await skip("apply", "[name=nickname]");
    assert.equal(
      await nav.locator('[href="#apply"]').getAttribute("aria-current"),
      "page",
    );
    await skip("status", "[name=receipt]");
    if (cfg.features.admin) await skip("admin", "[name=key]");
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await skip("", firstService);
  await p.goto(root);
  await p.locator("main").waitFor();
  await ready();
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
    await homeReady();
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
    assert.equal(await p.title(), cfg.nav.apply + " · " + cfg.name);
    await btn("提交申请").click();
    const receipt = await p.locator("code").innerText();
    assert.ok(/^[0-9a-f]{48}$/.test(receipt));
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
      await checkReviewVisit(b, root, key, cfg.apiPath);
      await visit("admin");
      await p.locator("[name=key]").fill(key);
      await btn("进入审核工作台").click();
      await p.locator(".reviewDesk h1:focus").waitFor();
      await p.locator("article").first().waitFor();
      p.on("dialog", (d) => d.accept());
      await p
        .locator("article")
        .nth(1)
        .getByRole("button", { name: "通过", exact: true })
        .click();
      await p.locator(".accepted").waitFor();
      await p
        .locator(".reviewDesk [role=status]")
        .filter({ hasText: "已标记为「已通过」" })
        .waitFor();
      await p.locator("article h3:focus").waitFor();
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
  if (process.env.CHECK_PUBLIC_PROJECTS === "fixture")
    await checkAcknowledgments(b, root);
  await checkFooter(p, root, cfg, ready);
  if (!existsSync("dist/website/acknowledgments.json")) {
    assert.equal(await p.locator('footer a[href="#thanks"]').count(), 0);
    assert.equal((await fetch(root + "/acknowledgments.json")).status, 404);
    await visit("thanks/project/retired");
    await homeReady();
    assert.equal(await p.locator("#thanks-title").count(), 0);
  }
  if (cfg.features.apply) {
    await checkApplicants(p, root, cfg, checkContrast);
    await checkSubmission(b, root, cfg);
    await checkReceiptLookup(b, root, cfg);
    await checkContinuity(b, root, cfg);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Browser OK:",
    b.version(),
    "10 responsive home widths;",
    cfg.features.apply ? "application enabled;" : "information-only;",
    "no external requests",
  );
} finally {
  await b.close();
  server.close();
}
