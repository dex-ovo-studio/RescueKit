import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { readFileSync as read } from "node:fs";
import { config } from "../tools/config.mjs";
import { createApp } from "../server/main.ts";
import { mobileBrand, session } from "./mini-runtime.mjs";
const cfg = config();
const defaults = {
  demo: true,
  miniOrigin: "",
  features: {
    ...cfg.features,
    apply: true,
    admin: true,
    about: true,
    news: true,
    events: true,
  },
};
const data = {
  nickname: "小河",
  email: "sample@example.org",
  consent: true,
  direction: cfg.directions[0],
};
test("build matches shared brand; each registered page has markup, logic and styles", () => {
  const root = "dist/miniprogram/";
  const manifest = JSON.parse(read(root + "app.json"));
  assert.equal(manifest.window.navigationBarTitleText, cfg.name);
  assert.equal(manifest.pages.length, 4);
  for (const page of manifest.pages)
    for (const ext of ["js", "wxml", "wxss"])
      assert.ok(read(root + page + "." + ext).length);
  assert.equal(
    JSON.parse(read(root + "project.config.json")).appid,
    "touristappid",
  );
  assert.match(read(root + "app.wxss", "utf8"), new RegExp(cfg.color, "i"));
  const { heroVideo, webImages, ...mobile } = cfg;
  for (const [field, name] of [
    ["hero", "ridge.jpg"],
    ["teamImage", "training.jpg"],
  ]) {
    assert.ok(
      read(root + "assets/" + name).equals(read("configs/media/" + cfg[field])),
    );
    assert.ok(
      read("dist/website/" + name).equals(
        read("configs/media/" + (webImages ?? cfg)[field]),
      ),
    );
  }
  assert.deepEqual(mobileBrand(), mobile);
});
test("home → detail, offline application, personal record and local clearing", async () => {
  const { load, service, alerts, nav, storage } = session(defaults);
  const home = load("home");
  home.slideChange({ detail: { current: 1 } });
  assert.equal(home.data.slide, 1);
  home.open({ currentTarget: { dataset: { view: "about" } } });
  assert.equal(nav[0], "/pages/detail/index?view=about&id=");
  assert.equal(load("detail", { view: "about" }).data.description, cfg.intro);
  if (cfg.events.length)
    assert.equal(
      load("detail", { view: "event", id: cfg.events[0].id }).data.title,
      cfg.events[0].name,
    );
  if (cfg.news.length)
    assert.equal(
      load("detail", { view: "news", id: cfg.news[0].id }).data.description,
      cfg.news[0].detail,
    );
  const apply = load("apply");
  apply.choose({ detail: { value: 0 } });
  await apply.submit({ detail: { value: { ...data, consent: ["yes"] } } });
  assert.equal(alerts.length, 0);
  assert.equal(apply.data.result.state, "local");
  assert.deepEqual(Object.keys([...storage.values()][0]).sort(), [
    "direction",
    "state",
  ]);
  const me = load("me");
  await new Promise((r) => setImmediate(r));
  assert.equal(me.data.item.direction, data.direction);
  me.confirmClear();
  assert.equal(me.data.confirming, true);
  assert.equal(storage.size, 1);
  me.clear({
    currentTarget: { dataset: { confirmation: String(me.data.confirmation) } },
  });
  assert.equal(storage.size, 0);
  for (const patch of [{ consent: false }, { email: "a@example.net" }])
    await assert.rejects(service.apply({ ...data, ...patch }));
});
test("disabled features block navigation, processing and direct page access", async () => {
  const { load, service, nav } = session({ ...defaults, features: {} });
  const home = load("home");
  assert.equal(home.data.shortcuts.length, 1);
  for (const view of ["apply", "event", "about", "news", "home", "unknown"])
    home.open({ currentTarget: { dataset: { view } } });
  assert.equal(load("detail", { view: "about" }).data.about, false);
  await assert.rejects(service.apply(data));
  await assert.rejects(service.status(""));
  assert.deepEqual(nav, []);
  home.open({ currentTarget: { dataset: { view: "me" } } });
  assert.deepEqual(nav, ["/pages/me/index"]);
});
test("carousel keys stay unique when an event ID is team; enabled actions keep their routes", () => {
  const { load, nav } = session({
    ...defaults,
    events: [{ id: "team", name: "示例活动" }],
  });
  const home = load("home");
  const { stories } = home.data;
  assert.equal(stories.length, 2);
  assert.equal(new Set(stories.map((s) => s.id)).size, 2);
  for (const { view, key } of [...stories, { view: "news" }, { view: "apply" }])
    home.open({ currentTarget: { dataset: { view, key } } });
  assert.deepEqual(nav, [
    "/pages/detail/index?view=about&id=",
    "/pages/detail/index?view=event&id=team",
    "/pages/detail/index?view=news&id=",
    "/pages/apply/index",
  ]);
  for (const view of ["admin", "events", "home", "unknown"])
    home.open({ currentTarget: { dataset: { view } } });
  assert.equal(nav.length, 4);
});
test("wx.request adapter → real loopback API → web review → client query", async (t) => {
  const key = randomBytes(32).toString("hex");
  const origin = "https://example.org";
  const s = createApp({
    cfg: { ...cfg, ...defaults },
    dbPath: ":memory:",
    adminKey: key,
  });
  s.listen(0, "127.0.0.1");
  await once(s, "listening");
  t.after(() => new Promise((resolve) => s.close(resolve)));
  const host = "http://127.0.0.1:" + s.address().port;
  const { service } = session(
    { ...defaults, miniOrigin: origin },
    async (opt) => {
      assert.equal(new URL(opt.url).origin, origin);
      const r = await fetch(host + new URL(opt.url).pathname, {
        method: opt.method,
        headers: opt.header,
        body: JSON.stringify(opt.data),
      });
      opt.success({ statusCode: r.status, data: await r.json() });
    },
  );
  const { receipt } = await service.apply(data);
  assert.equal((await service.status(receipt)).state, "pending");
  const decision = await fetch(host + cfg.apiPath + "/review/decide", {
    method: "POST",
    headers: {
      authorization: "Bearer " + key,
      "content-type": "application/json",
    },
    body: JSON.stringify({ id: 1, state: "declined" }),
  });
  assert.equal(decision.status, 200);
  assert.equal((await service.status(receipt)).state, "declined");
  await assert.rejects(service.status("unavailable"));
});
