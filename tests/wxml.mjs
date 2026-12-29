// Optional integration check. Run with the official WCC / WCSC on PATH.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { readFileSync as read, mkdirSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { session } from "./mini-runtime.mjs";
const root = "dist/miniprogram",
  dir = process.env.WX_COMPILER_DIR || "";
const pages = JSON.parse(read(root + "/app.json")).pages;
const command = (cmd, args) =>
  execFileSync(
    join(dir, cmd + (process.platform === "win32" ? ".exe" : "")),
    args,
    { cwd: root, encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
  );
const ctx = { console, window: {} };
vm.runInNewContext(
  command("wcc", [
    ...pages.map((f) => "./" + f + ".wxml"),
    "./parts/events.wxml",
  ]),
  ctx,
);
const css = (f) =>
  command("wcsc", ["./" + f + ".wxss"]).replaceAll("%%HERESUFFIX%%", "");
const common = css("app");
const compiled = new Map(pages.map((p) => [p, css(p)]));
const source = session();
const widths = [280, 320, 375, 430, 768, 1024, 390];
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 780 },
    offline: true,
  });
  await p.route("**/*", (route) => route.abort());
  const cfg = source.service.cfg;
  async function render(
    name,
    opts = {},
    capture = false,
    slide = 0,
    client = source,
  ) {
    const base = "pages/" + name + "/index";
    const controller = client.load(name, opts);
    if (slide) controller.slideChange({ detail: { current: slide } });
    const draw = ctx.$gwx("./" + base + ".wxml");
    const tree = draw(JSON.parse(JSON.stringify(controller.data)));
    assert.equal(tree.tag, "wx-page");
    const assets = {};
    for (const file of ["mark.png", "ridge.jpg", "training.jpg"])
      assets["/assets/" + file] =
        "data:image/" +
        (file.endsWith("jpg") ? "jpeg" : "png") +
        ";base64," +
        read(root + "/assets/" + file).toString("base64");
    await p.setContent(
      "<!doctype html><html lang='zh-CN'><meta charset=utf-8><style>body{margin:0}wx-view,wx-page,wx-button,wx-image,wx-form,wx-picker,wx-checkbox-group,wx-swiper,wx-swiper-item{display:block}wx-swiper-item{height:100%}wx-image{background-size:cover;background-position:center}wx-image[mode=aspectFit]{background-size:contain;background-repeat:no-repeat}wx-input{display:block;color:#777}wx-checkbox{display:inline-block;width:18px;height:18px;border:1px solid #888;border-radius:50%;margin-right:8px}" +
        common +
        compiled.get(base) +
        "</style>",
    );
    await p.evaluate(
      ({ tree, assets }) => {
        function render(node) {
          if (!node.tag) return document.createTextNode(String(node));
          const el = document.createElement(node.tag);
          for (const [k, v] of Object.entries(node.attr || {}))
            if (
              ["class", "mode", "data-key", "data-view", "bindtap"].includes(k)
            )
              el.setAttribute(k, v);
          if (node.tag === "wx-image")
            el.style.backgroundImage = "url(" + assets[node.attr.src] + ")";
          if (node.tag === "wx-input") el.textContent = node.attr.placeholder;
          const children =
            node.tag === "wx-swiper"
              ? [node.children[node.attr.current]]
              : node.children;
          for (const child of children || []) el.append(render(child));
          return el;
        }
        document.body.append(render(tree));
      },
      { tree, assets },
    );
    for (const width of widths) {
      await p.setViewportSize({ width, height: 780 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        base + " overflow at " + width,
      );
      const small = await p.locator("wx-button").evaluateAll((items) =>
        items
          .filter((el) => {
            const box = el.getBoundingClientRect();
            return box.height < 43.95 || box.width < 43.95;
          })
          .map((el) => el.className),
      );
      assert.deepEqual(small, [], base + " small control at " + width);
    }
    if (capture && process.env.CAPTURE === "1") {
      mkdirSync("docs/screenshots", { recursive: true });
      await p.screenshot({
        path: "docs/screenshots/mini-" + name + ".jpg",
        quality: 92,
      });
    }
    return controller;
  }
  const home = await render("home", {}, true);
  await p.getByText(cfg.name, { exact: true }).waitFor();
  if (cfg.features.events && cfg.events.length) {
    async function tapEvent(controller, selector) {
      const { bind, dataset } = await p
        .locator(selector)
        .first()
        .evaluate((e) => ({
          bind: e.getAttribute("bindtap"),
          dataset: { ...e.dataset },
        }));
      assert.equal(dataset.key, cfg.events[0].id);
      const before = source.nav.length;
      controller[bind]({ currentTarget: { dataset } });
      assert.equal(source.nav.length, before + 1);
      assert.equal(
        source.nav.at(-1),
        "/pages/detail/index?view=event&id=" + cfg.events[0].id,
      );
    }
    await tapEvent(home, ".event");
    const second = await render("home", {}, false, 1);
    await tapEvent(second, ".hero-hit");
    const target = new URL(source.nav.at(-1), "https://example.org");
    await render("detail", Object.fromEntries(target.searchParams));
    await p.getByText(cfg.events[0].name, { exact: true }).waitFor();
  } else await render("detail", { view: "about" });
  for (const online of [true, false]) {
    const named = {
      miniOrigin: online ? "https://example.org" : "",
      name: "溪谷志愿服务与自然教育协作社",
      nav: { ...cfg.nav, apply: "报名志愿服务", status: "查看申请结果" },
      features: {
        ...cfg.features,
        apply: true,
        about: true,
        events: true,
        news: true,
      },
      news: [],
      events: [],
    };
    const client = session(named);
    const caption = online ? named.nav.status : "本机记录";
    for (const [name, options] of [
      ["home", {}],
      ["detail", { view: "about" }],
    ]) {
      const page = await render(name, options, false, 0, client);
      assert.equal(await p.locator(".next-story").count(), 0);
      for (const [label, route] of [
        [caption, "me"],
        [named.nav.apply, "apply"],
      ]) {
        const el = p.getByText(label, { exact: true });
        const view = await el.getAttribute("data-view", { timeout: 2000 });
        const handler = await el.getAttribute("bindtap");
        page[handler]({ currentTarget: { dataset: { view } } });
        assert.equal(client.nav.at(-1), "/pages/" + route + "/index");
      }
    }
    named.features.apply = false;
    const disabled = session(named);
    for (const name of ["home", "detail", "me"]) {
      await render(name, { view: "about" }, false, 0, disabled);
      assert.equal(await p.locator("[data-view=apply]").count(), 0);
      assert.equal(await p.getByText(caption, { exact: true }).count(), 0);
    }
    await render("home", {}, false, 0, disabled);
    assert.equal(await p.locator(".profile[data-view=me]").count(), 1);
  }
  await render("apply", {}, true);
  await render("me");
  console.log(
    "WCC + WCSC, 4 views × 7 widths, alternate labels, offline and disabled paths, compiled view tree in Chromium. Not a device test.",
  );
} finally {
  await browser.close();
}
