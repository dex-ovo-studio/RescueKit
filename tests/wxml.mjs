// Optional integration check. Run with the official WCC / WCSC on PATH.
import { randomBytes } from "node:crypto";
import { readFileSync as read, mkdirSync } from "node:fs";
import { setImmediate as settle } from "node:timers/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { compileMini } from "./mini-compiled.mjs";
import { checkDisplay } from "./mini-display.mjs";
import { session } from "./mini-runtime.mjs";
const root = "dist/miniprogram";
const { common, compiled, draw } = compileMini();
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
    const controller = client.load(name, opts);
    if (slide) controller.slideChange({ detail: { current: slide } });
    await settle();
    await drawPage(name, controller, capture);
    return controller;
  }
  async function drawPage(name, controller, capture = false) {
    const base = "pages/" + name + "/index";
    const tree = draw(base, controller.data);
    assert.equal(tree.tag, "wx-page");
    function checkBindings(node) {
      if (!node.tag) return;
      for (const [key, value] of Object.entries(node.attr || {}))
        if (key.startsWith("bind"))
          assert.equal(typeof controller[value], "function", base + " " + key);
      if (node.tag === "wx-picker" && name === "apply")
        assert.deepEqual(
          Array.from(node.attr.range),
          controller.data.cfg.directions,
        );
      for (const child of node.children || []) checkBindings(child);
    }
    checkBindings(tree);
    const assets = {};
    for (const file of ["mark.png", "ridge.jpg", "training.jpg"])
      assets["/assets/" + file] =
        "data:image/" +
        (file.endsWith("jpg") ? "jpeg" : "png") +
        ";base64," +
        read(root + "/assets/" + file).toString("base64");
    // Inject the same physical insets for each side of a landscape device.
    const responsive = (css) =>
      css.replace(
        /env\(safe-area-inset-(left|right|bottom)\)/g,
        "var(--safe-$1, 0px)",
      );
    await p.setContent(
      "<!doctype html><html lang='zh-CN'><meta charset=utf-8><style>body{margin:0}wx-view,wx-page,wx-button,wx-image,wx-form,wx-picker,wx-checkbox-group,wx-swiper,wx-swiper-item{display:block}wx-swiper-item{height:100%}wx-image{background-size:cover;background-position:center}wx-image[mode=aspectFit]{background-size:contain;background-repeat:no-repeat}wx-input{display:block;color:#777}wx-checkbox{display:inline-block;width:18px;height:18px;border:1px solid #888;border-radius:50%;margin-right:8px}" +
        responsive(common) +
        responsive(compiled.get(base)) +
        "</style>",
    );
    await p.evaluate(
      ({ tree, assets }) => {
        function render(node) {
          if (!node.tag) return document.createTextNode(String(node));
          const el = document.createElement(node.tag);
          for (const [k, v] of Object.entries(node.attr || {}))
            if (
              k.startsWith("bind") ||
              [
                "class",
                "mode",
                "data-key",
                "data-view",
                "data-confirmation",
                "name",
                "formType",
                "confirmType",
                "password",
              ].includes(k)
            )
              el.setAttribute(k, v);
          if (["wx-button", "wx-input", "wx-picker"].includes(node.tag))
            el.tabIndex = 0;
          if (node.tag === "wx-image")
            el.style.backgroundImage = "url(" + assets[node.attr.src] + ")";
          if (node.tag === "wx-input") {
            const placeholder = document.createElement("span");
            placeholder.className = node.attr.placeholderClass || "";
            placeholder.textContent = node.attr.placeholder;
            el.append(placeholder);
          }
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
      const small = await p
        .locator("wx-button, wx-input, wx-picker, .agree")
        .evaluateAll((items) =>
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
  }
  async function trigger(page, selector, binding, value) {
    const { method, dataset } = await p.locator(selector).evaluate(
      (el, name) => ({
        method: el.getAttribute(name),
        dataset: { ...el.dataset },
      }),
      binding,
      { timeout: 2000 },
    );
    assert.equal(typeof page[method], "function");
    await page[method]({ currentTarget: { dataset }, detail: { value } });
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
  // A personal-page visit is not required to see a public contact address.
  for (const contact of [false, true])
    for (const apply of [false, true]) {
      const alias = "community-team-for-general-questions@example.org";
      const client = session({
        contact: alias,
        nav: { ...cfg.nav, contact: "合作与日常咨询" },
        features: { contact, apply, about: false, events: false, news: false },
      });
      const page = await render("home", {}, false, 0, client);
      assert.equal(await p.locator(".contact-toggle").count(), Number(contact));
      assert.equal(await p.locator(".tasks .primary").count(), Number(apply));
      assert.equal(await p.locator(".address").count(), 0);
      if (contact) {
        await trigger(page, ".contact-toggle", "bindtap");
        await drawPage("home", page);
        assert.equal(await p.locator(".address").textContent(), alias);
        assert.match(
          await p.locator(".contact-panel").innerText(),
          /不受理紧急求助/,
        );
        assert.match(
          await p.locator(".contact-toggle").innerText(),
          /合作与日常咨询/,
        );
        await trigger(page, ".contact-toggle", "bindtap");
        await drawPage("home", page);
        assert.equal(await p.locator(".address").count(), 0);
      }
      assert.equal(client.storage.size + client.nav.length, 0);
    }
  for (const online of [true, false]) {
    const named = {
      miniOrigin: online ? "https://example.org" : "",
      name: "溪谷志愿服务与自然教育协作社",
      directions: ["社区科普".repeat(10)],
      demo: true,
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
    const receipt = randomBytes(24).toString("hex");
    let first = true;
    const client = session(named, (request) => {
      if (first) {
        first = false;
        return request.fail({});
      }
      const data = request.url.endsWith("/apply")
        ? { receipt, state: "pending" }
        : { state: "accepted", direction: named.directions[0] };
      request.success({ statusCode: 200, data });
    });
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
    const form = await render("apply", {}, false, 0, client);
    assert.match(await p.locator(".progress-count").innerText(), /0 \/ 4/);
    assert.equal(await p.locator(".progress-step").count(), 4);
    assert.equal(await p.locator(".progress-step.done").count(), 0);
    const nickname = "wx-input[name=nickname]";
    assert.equal(await p.locator(nickname).getAttribute("confirmType"), "next");
    await trigger(form, nickname, "bindconfirm");
    assert.equal(form.data.focus, "email");
    await trigger(form, "wx-form", "bindsubmit", {});
    await drawPage("apply", form);
    assert.equal(await p.locator(".error").count(), 4);
    await trigger(form, "wx-picker", "bindchange", "0");
    await trigger(form, "wx-checkbox-group", "bindchange", ["yes"]);
    form.onHide();
    form.onShow();
    await drawPage("apply", form);
    assert.equal(form.data.choice, 0);
    assert.equal(form.data.consent, false);
    assert.match(await p.locator(".progress-count").innerText(), /1 \/ 4/);
    assert.equal(await p.locator(".progress-step.done").count(), 1);
    assert.match(await p.locator(".leave-hint").innerText(), /离开本页/);
    assert.equal(
      await p.getByText("请重新核对资料并勾选同意。", { exact: true }).count(),
      1,
    );
    const submit = async () => {
      assert.equal(await p.locator("[formType=submit]").count(), 1);
      await trigger(form, "wx-checkbox-group", "bindchange", ["yes"]);
      await trigger(form, "wx-form", "bindsubmit", {
        nickname: "小河",
        email: "sample@example.org",
        consent: ["yes"],
      });
      await drawPage("apply", form);
    };
    await submit();
    if (online) {
      assert.equal(await p.locator("[formType=submit]").count(), 0);
      assert.match(await p.locator(".error").innerText(), /核实/);
      assert.equal(await p.locator(".progress-area").count(), 0);
      await trigger(form, ".secondary", "bindtap");
      await drawPage("apply", form);
      await submit();
      assert.equal(await p.locator(".receipt").count(), 1);
      for (const returnsFirst of [false, true]) {
        const calls = [];
        const delayed = session(named, (q) => calls.push(q)).load("apply");
        delayed.choose({ detail: { value: "0" } });
        const pending = delayed.submit({
          detail: {
            value: {
              nickname: "小河",
              email: "sample@example.org",
              consent: ["yes"],
            },
          },
        });
        await drawPage("apply", delayed);
        assert.match(
          await p.locator(".leave-hint").innerText(),
          /核对申请结果/,
        );
        assert.equal(await p.locator(".receipt").count(), 0);
        assert.equal(await p.locator(".progress-area").count(), 0);
        delayed.onHide();
        if (returnsFirst) delayed.onShow();
        calls[0].success({
          statusCode: 200,
          data: { receipt, state: "pending" },
        });
        await pending;
        if (!returnsFirst) delayed.onShow();
        await drawPage("apply", delayed);
        assert.equal(await p.locator(".receipt").count(), 0);
        assert.equal(await p.locator("[data-view=me]").count(), 0);
        assert.equal(calls.length, 1);
        assert.equal(await p.locator(".leave-hint").count(), 0);
        await trigger(delayed, "[bindtap=reveal]", "bindtap");
        await drawPage("apply", delayed);
        assert.equal(await p.locator(".receipt").count(), 1);
        delayed.onHide();
        await drawPage("apply", delayed);
        assert.equal(await p.locator(".receipt").count(), 0);
      }
      form.onHide();
      form.onShow();
      await drawPage("apply", form);
    }
    assert.equal(await p.locator(".receipt").count(), 0);
    assert.equal(await p.locator(".leave-hint").count(), 0);
    assert.equal(await p.locator("[data-view=me]").count(), 1);

    const nextButton = await p.locator("[data-view=me]").evaluate((el) => ({
      method: el.getAttribute("bindtap"),
      dataset: { ...el.dataset },
    }));
    const actions = [];
    client.wx.navigateBack = ({ delta, complete }) => {
      actions.push(delta);
      complete();
    };
    client.stack.push(
      { route: "pages/me/index" },
      { route: "pages/apply/index" },
    );
    form[nextButton.method]({ currentTarget: { dataset: nextButton.dataset } });
    assert.deepEqual(actions, [1]);
    const me = await render("me", {}, false, 0, client);
    if (online) {
      const input = "wx-input[name=receipt]";
      assert.equal(await p.locator(input).getAttribute("password"), "true");
      assert.equal(
        await p.locator(input).getAttribute("confirmType"),
        "search",
      );
      await trigger(me, "wx-form", "bindsubmit", { receipt: "" });
      await drawPage("me", me);
      assert.equal(await p.locator(".error").count(), 1);
      assert.equal(await p.locator("[data-view=apply]").count(), 0);
      await trigger(me, input, "bindconfirm", receipt);
    }
    await drawPage("me", me);
    assert.equal(
      await p.locator(".selection .line-title").innerText(),
      named.directions[0],
    );
    await trigger(me, ".secondary", "bindtap");
    await drawPage("me", me);
    if (online) {
      assert.equal(await p.locator("wx-input[name=receipt]").count(), 1);
    } else {
      await trigger(me, ".confirm .primary", "bindtap");
      await drawPage("me", me);
      assert.equal(await p.locator("[data-view=apply]").count(), 1);
    }
    assert.equal(await p.locator(".selection").count(), 0);
    named.features.apply = false;
    const disabled = session(named);
    for (const name of ["home", "detail", "me", "apply"]) {
      await render(name, { view: "about" }, false, 0, disabled);
      assert.equal(await p.locator("[data-view=apply]").count(), 0);
      assert.equal(await p.getByText(caption, { exact: true }).count(), 0);
      assert.equal(await p.locator("wx-form").count(), 0);
    }
    await render("home", {}, false, 0, disabled);
    assert.equal(await p.locator(".profile[data-view=me]").count(), 1);
  }
  const events = Array.from({ length: 15 }, (_, i) => ({
    id: "open-" + i,
    name: "志愿服务体验日 " + i,
    day: "12",
    month: "03",
    time: "14:00",
    place: i === 14 ? "湖畔公园" : "志愿服务中心",
    detail: "请穿运动鞋",
    status: "开放日",
  }));
  const featured = session({
    events,
    news: events.map((x, i) => ({
      id: x.id,
      title: x.name,
      date: "2027-03-12",
      detail: i === 14 ? "湖畔公园" : "服务中心",
    })),
    features: { events: true, news: true, about: true, apply: true },
  });
  const cover = await render("home", {}, false, 0, featured);
  assert.equal(await p.locator(".event").count(), 3);
  const all = await p.locator(".browse-all").evaluate((el) => ({
    dataset: { ...el.dataset },
    bind: el.getAttribute("bindtap"),
  }));
  cover[all.bind]({ currentTarget: { dataset: all.dataset } });
  assert.equal(featured.nav.at(-1), "/pages/detail/index?view=event&id=");
  for (const [view, selector] of [
    ["event", ".event"],
    ["news", ".line"],
  ]) {
    const list = await render("detail", { view, id: "" }, false, 0, featured);
    assert.equal(await p.locator(selector).count(), 10);
    await trigger(list, "[bindtap=next]", "bindtap");
    await drawPage("detail", list);
    assert.equal(await p.locator(selector).count(), 15);
    await trigger(list, "wx-input", "bindinput", "湖畔");
    await drawPage("detail", list);
    assert.equal(await p.locator(selector).count(), 1);
    const row = await p.locator(selector).evaluate((el) => ({
      dataset: { ...el.dataset },
      bind: el.getAttribute("bindtap"),
    }));
    list[row.bind]({ currentTarget: { dataset: row.dataset } });
    assert.equal(
      featured.nav.at(-1),
      "/pages/detail/index?view=" + view + "&id=open-14",
    );
    await render("detail", { view, id: "open-14" }, false, 0, featured);
    await drawPage("detail", list);
    assert.equal(await p.locator(selector).count(), 1);
    await trigger(list, "wx-input", "bindconfirm", "无匹配内容");
    await drawPage("detail", list);
    assert.equal(await p.locator(".no-matches").count(), 1);
    await trigger(list, ".no-matches .link", "bindtap");
    await drawPage("detail", list);
    assert.equal(await p.locator(selector).count(), 10);
  }
  // Exercise the compiled template as well as the controller. Queries stay local.
  for (const online of [true, false])
    for (const apply of [true, false]) {
      const client = session({
        miniOrigin: online ? "https://example.org" : "",
        features: { events: true, news: true, apply, contact: !online },
        events: [{ ...events[0], name: "求救信号演练" }],
        news: [{ id: "lesson", title: "求救信号演练", date: "2027-03-12" }],
        nav: { ...cfg.nav, status: "凭回执核对结果", apply: "填写报名资料" },
      });
      client.wx.getAppBaseInfo = () => ({ fontSizeSetting: 22 });
      await p.emulateMedia({ colorScheme: online ? "light" : "dark" });
      for (const view of ["event", "news"]) {
        const list = await render("detail", { view }, false, 0, client);
        const actions = p.locator(".story-actions wx-button");
        const search = async (term) => {
          await trigger(list, "wx-input", "bindinput", term);
          await drawPage("detail", list);
        };
        for (const term of ["志愿服务时长申请进度", "防溺水培训记录查询"]) {
          await search(term);
          assert.equal(
            await p.locator(".no-matches .tip").innerText(),
            "此目录只检索公开内容，不提供个人时长或证明查询。",
          );
          assert.equal(await actions.count(), 0);
          assert.equal(await p.locator(".urgent").count(), 0);
          assert.equal(
            await p.locator(".no-matches [bindtap=reset]").count(),
            1,
          );
        }
        await search("防溺水培训报名");
        const note = await p.locator(".course-note").innerText();
        assert.match(note, /活动说明/);
        assert.equal(note.includes(cfg.nav.contact), !online);
        assert.equal(await p.locator(".urgent").count(), 0);
        assert.equal(await actions.count(), apply ? 2 : 0);
        assert.match(await p.locator(".footnote").innerText(), /报警或急救/);
        for (const term of [
          "非紧急救援咨询",
          "非紧急求助咨询",
          "防溺水安全知识",
          "模拟发生火灾",
          "紧急情况处置培训",
        ]) {
          await search(term);
          assert.equal(await p.locator(".urgent,.no-matches .tip").count(), 0);
          assert.equal(await actions.count(), apply ? 2 : 0);
          assert.match(await p.locator(".footnote").innerText(), /报警或急救/);
        }
        for (const term of [
          "求救",
          "救命",
          "报名时有人昏倒了",
          "防溺水培训现场有人落水",
          "非紧急求助咨询，有人掉水里了",
          "防溺水培训现场有人晕倒了",
          "急救培训现场急需帮助",
          "help me",
          "S.O.S.",
          "培训中发生火灾",
          "训练时摔伤了",
          "培训中发生紧急情况",
        ]) {
          await search(term);
          assert.match(await p.locator(".urgent").innerText(), /报警或急救/);
          assert.match(await p.locator(".urgent").innerText(), /不受理紧急求助/);
          assert.equal(await actions.count(), 0);
          assert.equal(await p.locator("[data-key]").count(), Number(term === "求救"));
        }
        for (const [term, target, label] of [
          ["查进度", "me", online ? "凭回执核对结果" : "本机记录"],
          ["入队", "apply", "填写报名资料"],
        ]) {
          await search(term);
          assert.equal(await p.locator(".urgent").count(), 0);
          assert.match(await p.locator(".footnote").innerText(), /报警或急救/);
          const tip = p.locator(".no-matches .tip");
          assert.equal(await tip.count(), Number(apply));
          assert.equal(await actions.count(), Number(apply));
          if (apply) {
            assert.equal(await actions.getAttribute("data-view"), target);
            assert.equal(await actions.innerText(), label);
            assert((await tip.innerText()).includes(label));
          }
        }
        await trigger(list, ".clear", "bindtap");
        await drawPage("detail", list);
        assert.equal(await p.locator(".no-matches,.urgent").count(), 0);
        assert.equal(await actions.count(), apply ? 2 : 0);
        assert.equal(client.storage.size + client.nav.length, 0);
      }
    }
  await p.emulateMedia({ colorScheme: "light" });
  await render("apply", {}, true);
  await render("me");
  await checkDisplay(p, cfg, render, drawPage, trigger);
  console.log(
    "WCC + WCSC, 4 views × 7 widths, alternate labels, feed search and urgent guidance, return navigation, form recovery, receipt lookup, offline and disabled paths, compiled view tree in Chromium. Not a device test.",
  );
} finally {
  await browser.close();
}
