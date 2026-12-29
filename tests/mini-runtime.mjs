import { readFileSync as read } from "node:fs";
import vm from "node:vm";
const src = "dist/miniprogram/";
export function mobileBrand() {
  return JSON.parse(
    read(src + "brand.js", "utf8").replace(/^module\.exports = /, ""),
  );
}
export function session(overrides = {}, request) {
  const cfg = mobileBrand();
  const settings = { ...cfg, ...overrides };
  const storage = new Map(),
    nav = [],
    alerts = [];
  let current;
  const wx = {
    navigateTo: ({ url, complete }) => {
      nav.push(url);
      complete?.();
    },
    setNavigationBarTitle: () => {},
    showToast: ({ title }) => alerts.push(title),
    setStorageSync: (k, v) => storage.set(k, v),
    getStorageSync: (k) => storage.get(k),
    removeStorageSync: (k) => storage.delete(k),
    request:
      request ||
      (() => {
        throw Error("Unexpected network");
      }),
  };
  const stack = [];
  const mod = { exports: {} };
  vm.runInNewContext(read(src + "service.js", "utf8"), {
    module: mod,
    wx,
    getCurrentPages: () => stack,
    require: (name) => {
      if (name !== "./brand") throw Error(name);
      return settings;
    },
  });
  const service = mod.exports;
  function load(name, opts = {}) {
    vm.runInNewContext(read(src + "pages/" + name + "/index.js", "utf8"), {
      Page: (obj) => {
        current = obj;
        current.setData = (patch) => Object.assign(obj.data, patch);
      },
      require: (n) => {
        if (n !== "../../service") throw Error(n);
        return service;
      },
      wx,
    });
    current.onLoad?.(opts);
    current.onShow?.();
    return current;
  }
  return { service, load, nav, alerts, storage, wx, stack };
}
