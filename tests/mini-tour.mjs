import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { checkSample } from "../tools/mini-tour/build.mjs";

// Exercise the packaging guard in memory, without touching the developer's files.
checkSample();
const guardedInputs = [
  "configs/brand.json",
  "configs/media/mark.png",
  "dist/miniprogram/app.json",
  "dist/miniprogram/brand.js",
  "dist/miniprogram/assets/training.jpg",
  "dist/miniprogram/pages/home/index.wxml",
  "dist/miniprogram/pages/detail/index.js",
  "dist/miniprogram/pages/detail/index.wxml",
];
for (const changed of guardedInputs) {
  assert.throws(
    () => checkSample((path) => (path === changed ? Buffer.from("custom") : read(path))),
    /reviewed public sample/,
  );
}

const file = process.argv[2] ?? "dist/guide/RescueKit-Mini.html";
const url = pathToFileURL(file).href;
const html = read(file, "utf8");
const scripts = Array.from(html.matchAll(/<script>(.*?)<\/script>/gs), (match) => match[1]);
assert.equal(scripts.length, 1);
assert.ok(scripts[0] === read("tools/mini-tour/viewer.js", "utf8").replaceAll("\r\n", "\n"));
const images = Array.from(html.matchAll(/data:image\/(?:png|jpeg);base64,([\w+/=]+)/g), (m) =>
  Buffer.from(m[1], "base64"),
);
assert.equal(images.length, 3);
for (const name of ["mark.png", "ridge.jpg", "training.jpg"])
  assert.ok(images.some((bytes) => bytes.equals(read("configs/media/" + name))));
assert.ok(
  !/<(?:form|input|textarea|select|iframe|object|embed|a|link|base)\b|__WXML|\$gwx|wx\.request|contenteditable|(?:^|[^a-f0-9])[a-f0-9]{48}(?![a-f0-9])/i.test(
    html,
  ),
);

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
  args: ["--disable-background-networking"],
});
try {
  const p = await browser.newPage({ offline: true });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 120));
  });
  p.on("popup", () => errors.push("popup"));
  p.on("websocket", () => errors.push("WebSocket"));
  p.on("request", (r) => {
    if (r.url() !== url) errors.push("Unexpected request");
  });
  await p.route("**/*", (route) => (route.request().url() === url ? route.continue() : route.abort()));
  await p.goto(url);
  const csp = await p.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  assert.match(csp, /default-src 'none'; connect-src 'none'/);
  assert.match(csp, /script-src 'sha256-/);
  assert.doesNotMatch(csp, /unsafe-|https?:/);
  const scenes = await p
    .locator("template[data-page]")
    .evaluateAll((items) => items.map(({ id, dataset }) => ({ id, page: dataset.page })));
  assert.deepEqual([...new Set(scenes.map((s) => s.page))].sort(), ["apply", "detail", "home", "me"]);
  const states = new Set(scenes.map((s) => s.id));
  const layouts = [
    [280, 520],
    [320, 640],
    [390, 812],
    [391, 680],
    [759, 720],
    [760, 550],
    [768, 1024],
    [844, 390],
    [881, 544],
    [1280, 900],
  ];
  let count = 0;
  for (const [width, height] of layouts) {
    await p.setViewportSize({ width, height });
    for (const [night, large] of [
      [false, false],
      [false, true],
      [true, true],
      [true, false],
    ]) {
      const visited = await p.evaluate(
        ({ night, large }) => {
          const get = (selector) => document.querySelector(selector);
          for (const [key, enabled] of [
            ["tone", night],
            ["scale", large],
          ]) {
            const control = get("#" + key);
            if (control.getAttribute("aria-pressed") !== String(enabled)) control.click();
          }
          const seen = [];
          const step = (id, selector) => {
            if (selector) get(selector).click();
            const expected = document.getElementById(id);
            const screen = get("wx-page");
            const paper = getComputedStyle(screen).getPropertyValue("--paper").trim();
            if (
              screen.textContent !== expected.content.querySelector("wx-page").textContent ||
              get("#topic").textContent !== expected.dataset.title ||
              get("nav [aria-current]").dataset.go !==
                (expected.dataset.group === "me" ? "records" : expected.dataset.group) ||
              getComputedStyle(get(".shell")).fontSize !== (large ? "19px" : "16px") ||
              paper !== (night ? "#182631" : "#fff") ||
              get(".receipt")
            )
              throw Error("Unexpected preview state " + id);
            if (document.documentElement.scrollWidth > innerWidth + 1)
              throw Error("Overflow " + id + " " + innerWidth);
            for (const label of document.querySelectorAll("#back, #next, nav button")) {
              const range = document.createRange();
              range.selectNodeContents(label.firstChild);
              if (range.getClientRects().length !== 1)
                throw Error("Wrapped control " + label.id + " at " + innerWidth + " on " + id);
            }
            for (const el of document.querySelectorAll("button, [role=button]")) {
              const box = el.getBoundingClientRect();
              if (
                box.left < -1 ||
                box.right > innerWidth + 1 ||
                box.width < 43.95 ||
                box.height < 43.95 ||
                el.scrollWidth > el.clientWidth + 1 ||
                el.scrollHeight > el.clientHeight + 1
              )
                throw Error(
                  "Control size " + id + " " + innerWidth + " " + (el.className || el.id || el.tagName),
                );
            }
            seen.push(id);
          };
          step("home");
          step("home-contact", ".contact-toggle");
          if (
            !get(".address")?.textContent.includes("@example.org") ||
            get(".contact-toggle").getAttribute("aria-expanded") !== "true"
          )
            throw Error("Missing public address");
          step("cover-contact", ".next-story");
          step("cover", ".contact-toggle");
          if (get(".address") || get(".contact-toggle").getAttribute("aria-expanded") !== "false")
            throw Error("Stale address");
          step("home", ".next-story");
          step("cover", ".next-story");
          step("event-map", ".hero-hit");
          step("cover", "#back");
          step("home", ".next-story");
          step("about", ".hero-hit");
          step("empty", "#preview .secondary");
          step("apply", "#preview .primary");
          if (get(".leave-hint")) throw Error("Unexpected warning before edits");
          step("errors", "wx-form .primary");
          if (document.querySelectorAll(".error").length !== 4) throw Error("Field errors");
          step("sample", "wx-input");
          if (
            document.querySelectorAll(".progress-step.done").length !== 3 ||
            !get(".progress-next").textContent.includes("资料使用说明")
          )
            throw Error("Progress before consent");
          if (!get(".leave-hint")?.textContent.includes("离开")) throw Error("Missing fallback text");
          if (get(".error")) throw Error("Stale error");
          step("missing", "wx-form .primary");
          step("agreed", ".agree");
          if (
            document.querySelectorAll(".progress-step.done").length !== 4 ||
            !get(".progress-next").textContent.includes("尚未保存")
          )
            throw Error("Completion boundary");
          step("sample", ".agree");
          if (document.querySelectorAll(".progress-step.done").length !== 3) throw Error("Stale consent");
          step("agreed", ".agree");
          step("saved", "wx-form .primary");
          if (get(".progress-area")) throw Error("Stale progress");
          if (get(".leave-hint")) throw Error("Unexpected warning after local confirmation");
          step("me", "#preview .primary");
          step("confirm", "#preview .secondary");
          step("me", ".confirm .secondary");
          step("confirm", ".secondary");
          step("cleared", ".confirm .primary");
          if (!get(".tip")?.textContent.includes("本机记录已清除") || get(".selection,.confirm"))
            throw Error("The cleared example still contains a record");
          step("home", "nav [data-go=home]");
          step("empty", ".profile");
          step("home", "#back");
          step("event", ".browse-all");
          step("event-filter", "wx-input");
          step("event-class", ".event");
          step("event-filter", "#back");
          if (document.activeElement !== get(".event")) throw Error("Lost event focus on Back");
          step("event-class", ".event");
          step("event-urgent", "#next");
          if (!get('.urgent[role="alert"]')?.textContent.includes("报警或急救") || get(".story-actions"))
            throw Error("Urgent guidance must replace applications");
          step("event-course", "#next");
          if (
            get(".urgent") ||
            !get(".course-note")?.textContent.includes("活动说明") ||
            !get(".footnote")?.textContent.includes("报警或急救") ||
            get(".story-actions")?.querySelectorAll("wx-button").length !== 2
          )
            throw Error("Expected course guidance and ordinary actions");
          step("event-incident", "#next");
          if (
            !get('.urgent[role="alert"]')?.textContent.includes("报警或急救") ||
            get(".story-actions,.course-note")
          )
            throw Error("An incident during a class must keep the safety guidance");
          step("event-enquiry", "#next");
          if (
            get(".urgent,.course-note") ||
            !get(".footnote")?.textContent.includes("报警或急救") ||
            get(".story-actions")?.querySelectorAll("wx-button").length !== 2
          )
            throw Error("A routine enquiry must retain the standard reminder");
          if (get("#next").dataset.go !== "event-records")
            throw Error("Missing records example");
          step("event-records", "#next");
          if (
            get("wx-input")?.textContent !== "志愿服务时长申请进度" ||
            get(".no-matches .tip")?.textContent !==
              "此目录只检索公开内容，不提供个人时长或证明查询。" ||
            get(".story-actions,.course-note,.urgent")
          )
            throw Error(
              "A personal record search must explain the limits of the public catalogue",
            );
          step("event", ".no-matches .link");
          if (
            get(".no-matches,.urgent") ||
            get(".story-actions")?.querySelectorAll("wx-button").length !== 2
          )
            throw Error(
              "Clearing a search must restore ordinary catalogue actions",
            );
          step("event-filter", "wx-input");
          step("event", ".clear");
          step("news", "nav [data-go=news]");
          step("news-orientation", "wx-button.line");
          step("news", "#back");
          step("news-filter", "wx-input");
          step("news-route", "wx-button.line");
          step("news-progress", "#next");
          if (
            !get(".no-matches .tip")?.textContent.includes("本机记录") ||
            !get('.story-actions [data-go="records"]') ||
            get('.story-actions [data-go="apply"]')
          )
            throw Error("Expected local records only");
          step("news-join", "#next");
          if (!get('.story-actions [data-go="apply"]') || get('.story-actions [data-go="records"]'))
            throw Error("Expected application only");
          step("apply", ".primary");
          step("home", "nav [data-go=home]");
          return seen;
        },
        { night, large },
      );
      assert.deepEqual(new Set(visited), states);
      count += states.size;
    }
  }

  // Follow the visible guide, then use keyboard and pointer on the narrow view.
  await p.setViewportSize({ width: 320, height: 520 });
  await p.reload();
  assert.equal(await p.locator("#back").isDisabled(), true);
  for (const id of [
    "event",
    "event-filter",
    "event-class",
    "event-urgent",
    "event-course",
    "event-incident",
    "event-enquiry",
    "event-records",
    "news",
    "news-filter",
    "news-route",
    "news-progress",
    "news-join",
    "apply",
    "errors",
    "sample",
    "agreed",
    "saved",
    "me",
    "confirm",
    "cleared",
    "home",
  ]) {
    assert.equal(await p.locator("#next").getAttribute("data-go"), id);
    await p.locator("#next").click();
  }
  await p.locator(".contact-toggle").press("Enter");
  assert(await p.locator(".contact-panel").isVisible());
  await p.keyboard.press("Escape");
  assert.equal(await p.locator(".contact-panel").count(), 0);
  assert(await p.locator(".contact-toggle").evaluate((el) => el === document.activeElement));
  await p.locator(".next-story").press("Enter");
  assert.equal(await p.locator(".cover").getAttribute("data-image"), "training.jpg");
  await p.keyboard.press("Escape");
  assert.equal(await p.locator(".cover").getAttribute("data-image"), "ridge.jpg");
  await p.locator("nav [data-go=event]").click();
  await p.locator("wx-input").press("Enter");
  await p.locator(".event").first().press("Enter");
  await p.keyboard.press("Escape");
  assert(await p.locator(".event").first().evaluate((el) => el === document.activeElement));
  await p.keyboard.press("Escape");
  assert(await p.locator("wx-input").evaluate((el) => el === document.activeElement));
  await p.locator("nav [data-go=home]").click();
  await p.locator(".tasks .primary").click();
  await p.locator("wx-form .primary").click();
  await p.locator("wx-picker").press("Space");
  await p.locator(".agree").click();
  assert.equal(await p.locator("wx-checkbox").innerText(), "✓");
  await p.locator("summary").click();
  const credits = await p.locator("pre").allTextContents();
  assert.deepEqual(
    credits,
    ["NOTICE", "LICENSE", "THIRD_PARTY_NOTICES.txt"].map((f) => read(f, "utf8").replaceAll("\r\n", "\n")),
  );
  assert.equal(
    await p.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth + 1 &&
        localStorage.length === 0 &&
        sessionStorage.length === 0,
    ),
    true,
  );
  assert.equal(p.url(), url);
  assert.deepEqual(errors, []);
  console.log(
    "Offline tour:",
    states.size,
    "scenes,",
    count,
    "layout checks,",
    guardedInputs.length,
    "sample guards, guide and keyboard OK, no external requests",
  );
} finally {
  await browser.close();
}
