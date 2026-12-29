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
const service = (path, data) =>
  new Promise((resolve, reject) => {
    wx.request({
      url: cfg.miniOrigin + cfg.apiPath + "/" + path,
      method: "POST",
      header: { "content-type": "application/json" },
      data,
      timeout: 10000,
      success: (r) =>
        r.statusCode === 200 && r.data && states[r.data.state]
          ? resolve(r.data)
          : reject(Error((r.data && r.data.error) || "暂时无法处理")),
      fail: () => reject(Error("请检查网络或服务地址")),
    });
  });
async function apply({ nickname, email, direction, consent }) {
  if (!cfg.features.apply) throw Error("申请已关闭");
  if (
    !nickname ||
    !nickname.trim() ||
    nickname.length > 32 ||
    !cfg.directions.includes(direction) ||
    consent !== true
  )
    throw Error("请填写昵称、方向并确认说明");
  if (
    !email ||
    email.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    (demo && !email.toLowerCase().endsWith("@example.org"))
  )
    throw Error(demo ? "请使用 example.org 邮箱" : "请检查邮箱");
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
    try {
      return wx.getStorageSync(storageKey) || null;
    } catch {
      throw Error("读取失败，请重新打开本页");
    }
  }
  if (!/^[a-f0-9]{48}$/.test(receipt)) throw Error("请检查回执");
  const r = await service("status", { receipt });
  return { state: r.state, direction: r.direction };
}
function open(e) {
  const { view, key = "" } = e.currentTarget.dataset;
  if (view === "me" || (view === "apply" && cfg.features.apply))
    return wx.navigateTo({ url: "/pages/" + view + "/index" });
  const { about, news, events } = cfg.features;
  const enabled =
    (view === "about" && about) ||
    (view === "news" && news) ||
    (view === "event" && events);
  if (!enabled) return;
  wx.navigateTo({
    url:
      "/pages/detail/index?view=" +
      encodeURIComponent(view) +
      "&id=" +
      encodeURIComponent(key),
  });
}
module.exports = {
  cfg,
  connected,
  demo,
  apply,
  status,
  states,
  open,
  storageKey,
};
