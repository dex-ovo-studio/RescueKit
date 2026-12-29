const cfg = require("./brand");
const connected = Boolean(cfg.miniOrigin);
const demo = cfg.demo || !connected;
const states = {
  pending: "待审核",
  accepted: "已通过",
  declined: "未通过",
  local: "本机演示 · 未发送",
};
const storageKey = "rescuekit.demo." + cfg.name;
const validReceipt = (s) => typeof s === "string" && /^[a-f0-9]{48}$/.test(s);
const validField = (s, limit) =>
  typeof s === "string" &&
  s.trim().length > 0 &&
  s.length <= limit &&
  !/[\u0000-\u001f\u007f]/.test(s);

function applicationErrors({ nickname, email, direction, consent }) {
  const errors = {};
  if (!validField(nickname, 32)) errors.nickname = "请填写昵称，限 32 个字符";
  if (!validField(email, 120) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = "请填写完整的邮箱地址";
  else if (demo && !email.toLowerCase().endsWith("@example.org"))
    errors.email = "演示请使用 example.org 邮箱";
  if (!validField(direction, 40) || !cfg.directions.includes(direction))
    errors.direction = "请选择服务方向";
  if (consent !== true) errors.consent = "请阅读说明后勾选同意";
  return errors;
}

function unavailable(path) {
  if (path === "status") return Error("暂时无法查询，请稍后重试");
  // A lost response can follow a successful write. Never retry it automatically.
  const err = Error("无法确认提交结果，请先向组织核实，避免重复申请。");
  err.uncertain = true;
  return err;
}
async function service(path, data) {
  let reply;
  try {
    reply = await new Promise((resolve, reject) => {
      wx.request({
        url: cfg.miniOrigin + cfg.apiPath + "/" + path,
        method: "POST",
        header: { "content-type": "application/json" },
        data,
        timeout: 10000,
        success: resolve,
        fail: reject,
      });
    });
  } catch {
    throw unavailable(path);
  }
  const { statusCode, data: body } = reply || {};
  if (statusCode === 429) throw Error("操作频繁，请稍后重试");
  if (statusCode === 404) {
    if (path === "status" && body && body.error === "未找到该回执")
      throw Error("未找到这份申请，请核对回执后重试");
    throw Error("申请服务暂未开放");
  }
  if (statusCode === 400)
    throw Error(path === "apply" ? "提交未通过，请核对申请内容" : "请检查回执");
  if (statusCode >= 400 && statusCode < 500 && statusCode !== 408)
    throw Error("暂时无法使用申请服务，请联系组织");
  if (
    statusCode !== 200 ||
    !body ||
    !["pending", "accepted", "declined"].includes(body.state)
  )
    throw unavailable(path);
  if (path === "apply") {
    if (!validReceipt(body.receipt)) throw unavailable(path);
    return { receipt: body.receipt, state: body.state };
  }
  if (!validField(body.direction, 40)) throw unavailable(path);
  return { state: body.state, direction: body.direction };
}

async function apply({ nickname, email, direction, consent }) {
  if (!cfg.features.apply) throw Error("申请已关闭");
  const [error] = Object.values(
    applicationErrors({ nickname, email, direction, consent }),
  );
  if (error) throw Error(error);
  if (connected)
    return service("apply", {
      nickname: nickname.trim(),
      email,
      direction,
      consent,
    });
  const local = { direction, state: "local" };
  try {
    wx.setStorageSync(storageKey, local);
  } catch {
    throw Error("保存失败，请检查本机存储空间");
  }
  return local;
}
async function status(receipt) {
  if (!cfg.features.apply) throw Error("申请已关闭");
  if (!connected) {
    let local;
    try {
      local = wx.getStorageSync(storageKey);
    } catch {
      throw Error("读取失败，请重新打开本页");
    }
    if (local === undefined || local === null || local === "") return null;
    if (local.state !== "local" || !validField(local.direction, 40))
      throw Error("无法识别本机记录，可清除后重新体验");
    return { direction: local.direction, state: "local" };
  }
  if (!validReceipt(receipt))
    throw Error("请粘贴完整的 48 位回执，仅含数字和小写字母 a 至 f");
  return service("status", { receipt });
}
function destination(view, key) {
  if (view === "me" || (view === "apply" && cfg.features.apply))
    return "/pages/" + view + "/index";
  const { about, news, events } = cfg.features;
  if (
    (view === "about" && about) ||
    (view === "news" && news) ||
    (view === "event" && events)
  )
    return (
      "/pages/detail/index?view=" +
      encodeURIComponent(view) +
      "&id=" +
      encodeURIComponent(key)
    );
  return "";
}
function previousIsRecord() {
  if (typeof getCurrentPages !== "function") return false;
  const pages = getCurrentPages();
  return pages.length > 1 && pages[pages.length - 2].route === "pages/me/index";
}

// A navigation callback belongs to a single visible page and a single tap.
// Do not let a callback from a previous visit unlock a later transition.
function open(e) {
  if (this.away || this.moving || this.data?.busy || this.data?.waitingReceipt)
    return;
  const { view, key = "" } = e.currentTarget.dataset;
  const url = destination(view, key);
  if (!url) return;
  const move = (this.moving = {});
  const fail = () => {
    if (this.moving !== move || this.away) return;
    this.moving = null;
    wx.showToast({ title: "未能打开页面，请重试", icon: "none" });
  };
  const complete = () => {
    if (this.moving === move) this.moving = null;
  };
  try {
    if (view === "me" && this.data?.result) {
      if (typeof wx.navigateBack === "function" && previousIsRecord())
        return wx.navigateBack({ delta: 1, fail, complete });
      if (typeof wx.redirectTo === "function")
        return wx.redirectTo({ url, fail, complete });
    }
    return wx.navigateTo({ url, fail, complete });
  } catch {
    fail();
  }
}
// Read only the host's text-size setting on entry and after returning. Never
// store or transmit device information. Older runtimes retain the default size.
function withDisplay(page) {
  const original = page.onShow,
    hide = page.onHide,
    unload = page.onUnload;
  return {
    ...page,
    data: { ...page.data, typeScale: "" },
    onHide(...args) {
      this.away = true;
      this.moving = null;
      if (hide) return hide.apply(this, args);
    },
    onUnload(...args) {
      this.away = true;
      this.moving = null;
      if (unload) return unload.apply(this, args);
    },
    onShow(...args) {
      this.away = false;
      let size = 0;
      try {
        const info =
          typeof wx.getAppBaseInfo === "function" ? wx.getAppBaseInfo() : null;
        if (Number.isFinite(info?.fontSizeSetting)) size = info.fontSizeSetting;
      } catch {}
      const typeScale = size >= 22 ? "type-xl" : size >= 19 ? "type-lg" : "";
      if (this.data.typeScale !== typeScale) this.setData({ typeScale });
      if (original) return original.apply(this, args);
    },
  };
}
module.exports = {
  withDisplay,
  cfg,
  connected,
  demo,
  applicationErrors,
  apply,
  status,
  states,
  open,
  storageKey,
};
