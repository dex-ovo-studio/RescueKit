import { createHash } from "node:crypto";
import { mkdirSync, readFileSync as read, writeFileSync } from "node:fs";
import { setImmediate as settle } from "node:timers/promises";
import { compileMini } from "../../tests/mini-compiled.mjs";
import { session } from "../../tests/mini-runtime.mjs";

const root = "dist/miniprogram/";
const media = ["mark.png", "ridge.jpg", "training.jpg"];
const notices = ["NOTICE", "LICENSE", "THIRD_PARTY_NOTICES.txt"];
const text = (path) => read(path, "utf8").replaceAll("\r\n", "\n");
const html = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// Review both the default sample and the files the renderer actually consumes.
// Intentionally exclude version labels, project settings and unrelated files.
export function sampleDigest(load = read) {
  const inputs = [
    "configs/brand.json",
    ...notices,
    ...media.flatMap((name) => ["configs/media/" + name, root + "assets/" + name]),
    ...[
      "app.json",
      "brand.js",
      "service.js",
      "parts/events.wxml",
      "app.wxss",
      ...["home", "detail", "apply", "me"].flatMap((name) =>
        ["js", "wxml", "wxss"].map((ext) => "pages/" + name + "/index." + ext),
      ),
    ].map((path) => root + path),
  ];
  const hash = createHash("sha256");
  for (const path of inputs) {
    const bytes = load(path);
    const data = /\.(png|jpg)$/.test(path) ? bytes : bytes.toString("utf8").replaceAll("\r\n", "\n");
    hash.update(path).update(createHash("sha256").update(data).digest());
  }
  return hash.digest("hex");
}

export function checkSample(load) {
  if (sampleDigest(load) !== "e86bdb805c22e9711ec025d0313ba8cabd785bec1cb317238b12a16333f6b21e")
    throw Error(
      "This tour requires the reviewed public sample. Rebuild an unmodified copy with pnpm run build:mini.",
    );
}

const values = { nickname: "小河", email: "demo@example.org" };
const input = (value) => ({ detail: { value } });

// Convert only visible elements. Do not ship native handlers or controller state.
function snapshot(node, id, group) {
  if (!node.tag) return html(node);
  const { tag, attr: a = {}, children = [] } = node;
  if (
    !/^wx-(page|view|text|image|button|swiper|swiper-item|input|picker|form|label|checkbox-group|checkbox)$/.test(
      tag,
    )
  )
    throw Error("Review new component before including it in the tour");
  const content = tag === "wx-swiper" ? [children[a.current]] : children;
  let inner = content.map((child) => snapshot(child, id, group)).join("");
  let attrs = a.class ? ' class="' + html(a.class) + '"' : "";
  let target,
    label = a.ariaLabel;
  if (a.ariaRole === "alert") attrs += ' role="alert"';
  if (a.ariaHidden === "true") attrs += ' aria-hidden="true"';
  if (tag === "wx-image") {
    const image = media.find((name) => a.src === "/assets/" + name);
    if (!image) throw Error("Image outside the sample");
    attrs += ' data-image="' + image + '"';
  }
  if (tag === "wx-checkbox") {
    attrs += ' aria-hidden="true"';
    label = "";
    if (a.checked) inner = "✓";
  }
  if (tag === "wx-button") {
    target = a["data-view"]
      ? [a["data-view"], a["data-key"]].filter(Boolean).join("-")
      : {
          nextStory: id.replace(/^(home|cover)/, (name) => (name === "home" ? "cover" : "home")),
          toggleContact: id.endsWith("-contact") ? id.slice(0, -8) : id + "-contact",
          reset: group,
          confirmClear: "confirm",
          cancelClear: "me",
          clear: "cleared",
        }[a.bindtap];
    if (target === "me" && id !== "saved") target = "records";
    if (a.formType === "submit")
      target = {
        apply: "errors",
        errors: "errors",
        sample: "missing",
        missing: "missing",
        agreed: "saved",
      }[id];
    if (!target) throw Error("Unmapped tour button");
  }
  if (tag === "wx-input") {
    const value = a.value || (["sample", "missing", "agreed"].includes(id) && values[a.name]);
    const display = html(value || a.placeholder).replace("@", "@<wbr>");
    inner = value ? display : '<span class="muted">' + display + "</span>";
    if (a.bindinput === "search") {
      target = a.value ? group : group + "-filter";
      label = a.value ? "清空筛选示例" : "查看筛选示例";
    }
  }
  if ((tag === "wx-input" || tag === "wx-picker") && ["apply", "errors"].includes(id)) {
    target = "sample";
    label = a.ariaLabel + "，查看填写示例";
  }
  if (a.class === "agree") {
    attrs += ' aria-pressed="' + (id === "agreed") + '"';
    target = id === "agreed" ? "sample" : "agreed";
  }
  if (a.bindtap === "toggleContact") attrs += ' aria-expanded="' + id.endsWith("-contact") + '"';
  if (label) attrs += ' aria-label="' + html(label) + '"';
  if (target) attrs += ' role="button" tabindex="0" data-go="' + html(target) + '"';
  return `<${tag}${attrs}>${inner}</${tag}>`;
}

async function scenes(draw) {
  const client = session();
  const { cfg } = client.service;
  const templates = [];
  const capture =
    (name, page, group = name) =>
    (id, title, note, next) => {
      const tree = draw("pages/" + name + "/index", page.data);
      templates.push(`<template id="${html(id)}" data-page="${name}" data-group="${group}"
      data-title="${html(title)}" data-note="${html(note)}" data-next="${html(next)}">
      ${snapshot(tree, id, group)}
    </template>`);
    };

  const home = client.load("home");
  const start = capture("home", home);
  function contact(id) {
    home.toggleContact();
    start(id + "-contact", "查看联系方式", "这是虚构的联系地址。点“收起”可继续浏览，不会发送消息。", "event");
    home.toggleContact();
  }
  start("home", "从首页出发", "点封面认识团队，点“联系我们”查看日常咨询方式。", "event");
  contact("home");
  home.nextStory();
  start("cover", "切换封面", "点图片查看这场活动，右下角的箭头可以切回第一张图。", "event-map");
  contact("cover");
  capture("detail", client.load("detail", { view: "about" }), "home")(
    "about",
    "认识团队",
    "阅读示例团队的介绍。下方两个入口分别通往申请和本机记录。",
    "event",
  );

  for (const [view, rows, query, title, next] of [
    ["event", cfg.events, "社区", "活动", "news"],
    ["news", cfg.news, "巡护", "公告", "apply"],
  ]) {
    const page = client.load("detail", { view });
    const list = capture("detail", page, view);
    list(
      view,
      "浏览" + title,
      "点搜索框，看看“" + query + "”的筛选结果。点" + title + "名称可查看详情。",
      view + "-filter",
    );
    page.search(input(query));
    list(
      view + "-filter",
      "筛选" + title,
      "点结果查看详情，或点“清空”恢复完整列表。",
      view + "-" + rows[1].id,
    );
    if (view === "event") {
      page.search(input("求救"));
      list(
        "event-urgent",
        "紧急求助提示",
        "这里不能呼救。遇险请立即拨打当地报警或急救电话。点“查看全部”清除搜索。",
        "event-course",
      );
      page.search(input("防溺水培训报名"));
      list(
        "event-course",
        "查找培训活动",
        "这是课程查询。请在活动说明中查找报名方式，团队入队申请不能代替课程报名。",
        "event-incident",
      );
      page.search(input("防溺水培训，有人掉水里了"));
      list(
        "event-incident",
        "培训中发生险情",
        "同一句话里还有人落水的描述，页面优先显示报警和急救提示。不要等候搜索结果或留言回复。",
        "event-enquiry",
      );
      page.search(input("非紧急救援咨询"));
      list(
        "event-enquiry",
        "非紧急咨询",
        "普通咨询会保留常规入口。遇险时请立即拨打当地报警或急救电话。",
        "event-records",
      );
      page.search(input("志愿服务时长申请进度"));
      list(
        "event-records",
        "时长查询提示",
        "这里查不到个人服务时长或培训记录。点“查看全部”返回活动列表，或继续浏览公告。",
        next,
      );
    } else {
      page.search(input("查进度"));
      list(
        "news-progress",
        "查询进度提示",
        "这份演示只有本机记录。点下方入口查看示例，或继续看入队提示。",
        "news-join",
      );
      page.search(input("入队"));
      list(
        "news-join",
        "查找申请入口",
        "列表中没有匹配公告时，可从下方入口查看申请步骤。",
        next,
      );
    }
    for (const row of rows)
      capture("detail", client.load("detail", { view, id: row.id }), view)(
        view + "-" + row.id,
        title + "详情",
        view === "event"
          ? "核对时间、地点和参加方式。点“返回”回到刚才的画面。"
          : "这里显示公告的日期和正文。想了解申请流程，可以点“加入我们”。",
        view === "event" ? "event-urgent" : "news-progress",
      );
  }

  const me = client.load("me");
  await settle();
  const record = capture("me", me);
  record("empty", "尚无记录", "点“加入我们”体验申请，也可以直接查看已有记录的样例。", "me");
  const empty = client.load("apply");
  const blank = capture("apply", empty);
  blank(
    "apply",
    "体验申请",
    "上方显示四个必填项的进度。点保存查看空表提示，或点输入框查看虚构资料。",
    "errors",
  );
  await empty.submit(input({}));
  blank("errors", "查看填写提示", "昵称、邮箱、方向和同意项都有提示。点输入框查看填写示例。", "sample");
  const page = client.load("apply");
  const form = capture("apply", page);
  for (const [id, value] of Object.entries(values)) page.edit({ currentTarget: { id }, ...input(value) });
  page.choose(input(1));
  form(
    "sample",
    "核对示例资料",
    "已填写三项。昵称和邮箱都是虚构的。阅读说明后，点勾选框预览下一步。",
    "agreed",
  );
  await page.submit(input({ ...values, consent: [] }));
  form("missing", "还需确认说明", "没有勾选同意时，申请会停在这里。点勾选框查看确认后的样例。", "agreed");
  page.agree(input(["yes"]));
  form(
    "agreed",
    "查看确认状态",
    "四项已填妥，尚未保存。点“保存演示申请”查看结果，浏览器不会保存资料。",
    "saved",
  );
  await page.submit(input({ ...values, consent: ["yes"] }));
  form("saved", "查看保存结果", "在小程序的本机演示中，只保留最近选择的服务方向。点按钮查看记录。", "me");
  await me.lookup();
  record("me", "查看本机记录", "这是已保存的示例。点“清除本机记录”查看确认步骤。", "confirm");
  me.confirmClear();
  record("confirm", "确认清除", "可以保留示例或查看清除后的画面。导览不会更改设备中的数据。", "cleared");
  me.clear({ currentTarget: { dataset: { confirmation: me.data.confirmation } } });
  if (!me.data.cleared || me.data.item) throw Error("The sample record was not cleared");
  record("cleared", "记录已清除", "演示到此结束。回首页重新浏览，或从这里再看一次申请流程。", "home");
  return templates.join("\n");
}

// Size the original rules against the preview column, not the desktop window.
function previewStyle(css) {
  if (/<|@import|url\s*\(/i.test(css)) throw Error("Unexpected style source");
  return css
    .replaceAll("\r\n", "\n")
    .replace(
      /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*body\s*\{([^{}]*)\}\s*\}/,
      ".night wx-page {$1}",
    )
    .replace(/\bbody\b/g, "wx-page")
    .replace(/@media\s*(?=\((?:max-width|min-width|orientation):)/g, "@container ")
    .replace(/(\d)vw\b/g, "$1cqw");
}

async function build() {
  checkSample();
  const { draw, common, compiled } = compileMini();
  const content = await scenes(draw);
  const images = media.map((name) => {
    const type = name.endsWith(".jpg") ? "jpeg" : "png";
    const data = read(root + "assets/" + name).toString("base64");
    return `wx-image[data-image="${name}"]{background-image:url(data:image/${type};base64,${data})}`;
  });
  const style = [text("tools/mini-tour/viewer.css"), previewStyle(common), ...images].join("\n");
  const script = text("tools/mini-tour/viewer.js");
  const pages = [...compiled].map(([key, css]) => [key.split("/")[1], previewStyle(css)]);
  const skins = pages.map(([name, css]) => `<template id="skin-${name}"><style>${css}</style></template>`);
  const permit = (source) => "'sha256-" + createHash("sha256").update(source).digest("base64") + "'";
  const styles = [style, ...pages.map(([, css]) => css)].map(permit).join(" ");
  const credits = notices.map((name) => `<h3>${name}</h3><pre><code>${html(text(name))}</code></pre>`);
  const document = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'; img-src data:; script-src ${permit(script)}; style-src ${styles}">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="format-detection" content="telephone=no,email=no,address=no">
  <title>RescueKit 小程序离线导览</title>
  <style>${style}</style>
</head>
<body>
<header>
  <h1><b>RescueKit</b>小程序离线导览</h1>
  <div class="switches">
    <button id="tone" aria-pressed="false">深色</button>
    <button id="scale" aria-pressed="false">大字</button>
  </div>
</header>
<main>
  <aside>
    <nav aria-label="导览章节">
      <button data-go="home">首页</button>
      <button data-go="event">活动</button>
      <button data-go="news">公告</button>
      <button data-go="apply">申请</button>
      <button data-go="records">记录</button>
    </nav>
    <div aria-live="polite" aria-atomic="true">
      <h2 id="topic" tabindex="-1"></h2>
      <p id="note"></p>
    </div>
    <div class="step">
      <button id="back" disabled>返回</button>
      <button id="next"></button>
    </div>
    <p class="notice-tour"><strong>只读演示</strong>　仅切换虚构样例，无法输入、提交或登录。无外链和网络请求。</p>
    <noscript>请在允许本地脚本的浏览器中打开此文件。</noscript>
  </aside>
  <section id="preview" aria-label="小程序页面预览"></section>
</main>
<footer>
  <details>
    <summary>关于导览与许可</summary>
    <p>画面来自 RescueKit 公开示例，原生控件由浏览器模拟。点击章节或预览中的按钮切换画面，按 Esc 返回。无需安装微信开发者工具。</p>
    ${credits.join("\n")}
  </details>
</footer>
${skins.join("\n")}
${content}
<script>${script}</script>
</body>
</html>`;
  checkSample();
  mkdirSync("dist/guide", { recursive: true });
  const file = "dist/guide/RescueKit-Mini.html";
  writeFileSync(file, document);
  console.log(file, Buffer.byteLength(document), "bytes");
}

if (import.meta.main) await build();
