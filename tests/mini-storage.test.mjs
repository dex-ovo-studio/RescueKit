import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate as settle } from "node:timers/promises";
import { session } from "./mini-runtime.mjs";

const direction = "社区科普";
const offline = {
  miniOrigin: "",
  demo: true,
  directions: [direction],
  features: { apply: true },
};
const form = {
  detail: {
    value: { nickname: "小河", email: "demo@example.org", consent: ["yes"] },
  },
};

function unavailable() {
  throw Error("synthetic platform detail");
}

test("a failed offline save stays on the form and can be retried", async (t) => {
  const { load, storage, alerts, service } = session(offline);
  const page = load("apply");
  page.choose({ detail: { value: 0 } });
  const write = t.mock.method(storage, "set", unavailable);
  await page.submit(form);
  assert.equal(page.data.result, null);
  assert.equal(page.data.busy, false);
  assert.equal(storage.size, 0);
  assert.deepEqual(alerts, ["保存失败，请检查本机存储空间"]);

  write.mock.restore();
  await page.submit(form);
  assert.equal(page.data.result.state, "local");
  assert.deepEqual(
    { ...storage.get(service.storageKey) },
    {
      direction,
      state: "local",
    },
  );
});

test("a failed read recovers when the personal page reopens", async (t) => {
  const { load, storage, service, alerts } = session(offline);
  const key = service.storageKey;
  storage.set(key, { direction, state: "local" });
  const read = t.mock.method(storage, "get", unavailable);
  const page = load("me");
  await settle();
  assert.equal(page.data.busy, false);
  assert.equal(page.data.item, null);
  assert.deepEqual(alerts, ["读取失败，请重新打开本页"]);

  read.mock.restore();
  page.onShow();
  await settle();
  assert.equal(page.data.item.direction, direction);
  assert.equal(alerts.length, 1);
});

test("a failed clear keeps the item visible until a successful retry", async (t) => {
  const { load, storage, service, alerts } = session(offline);
  const key = service.storageKey;
  storage.set(key, { direction, state: "local" });
  storage.set("unrelated", "keep");
  const page = load("me");
  await settle();
  assert.equal(page.data.item.direction, direction);
  page.confirmClear();
  const remove = t.mock.method(storage, "delete", unavailable);
  page.clear(tap(page));
  assert.equal(alerts.at(-1), "本机记录清除失败，请重试");
  assert.equal(storage.has(key), true);
  assert.equal(page.data.item.direction, direction);

  remove.mock.restore();
  page.clear(tap(page));
  assert.equal(page.data.item, null);
  assert.equal(storage.has(key), false);
  assert.equal(storage.get("unrelated"), "keep");
  const reopened = load("me");
  await settle();
  assert.equal(reopened.data.item, null);
  assert.equal(alerts.length, 1);
});

test("hiding a connected result leaves the offline record intact", () => {
  const { load, storage, service } = session({
    ...offline,
    miniOrigin: "https://example.org",
  });
  storage.set(service.storageKey, { direction, state: "local" });
  const page = load("me");
  page.setData({ item: { direction, state: "pending" } });
  page.clear();
  assert.equal(page.data.item, null);
  assert.equal(storage.has(service.storageKey), true);
});

const local = { direction, state: "local" };
const replacement = { direction: "公益课堂", state: "local" };
const tap = (page) => ({
  currentTarget: { dataset: { confirmation: page.data.confirmation } },
});

test("local removal needs the current confirmation, including after cancellation and return", async () => {
  const { load, storage, service } = session(offline);
  const key = service.storageKey;
  storage.set(key, local);
  const page = load("me");
  await settle();
  page.clear();
  assert.equal(storage.get(key), local);
  for (const reset of ["cancel", "return"]) {
    page.confirmClear();
    const earlier = tap(page);
    page.clear();
    page.clear({ currentTarget: { dataset: {} } });
    assert.equal(storage.has(key), true);
    if (reset === "cancel") page.cancelClear(earlier);
    else {
      page.onHide();
      storage.set(key, replacement);
      page.onShow();
      await settle();
    }
    const current = storage.get(key);
    assert.equal(page.data.confirming, false);
    page.clear(earlier);
    assert.equal(storage.get(key), current);
    page.confirmClear();
    page.cancelClear(earlier);
    page.clear(earlier);
    assert.equal(storage.get(key), current);
    assert.equal(page.data.confirming, true);
    page.cancelClear(tap(page));
  }
  page.confirmClear();
  page.clear(tap(page));
  assert.equal(storage.has(key), false);
});

test("hidden and unloaded record pages cannot read or remove local data from stale taps", async () => {
  for (const leave of ["onHide", "onUnload"]) {
    const { load, service, storage, wx } = session(offline);
    storage.set(service.storageKey, local);
    const page = load("me");
    await settle();
    page.confirmClear();
    const button = tap(page);
    page[leave]();
    const snapshot = JSON.stringify(page.data);
    let reads = 0;
    wx.getStorageSync = () => ++reads;
    page.clear(button);
    page.cancelClear(button);
    page.confirmClear();
    await page.lookup();
    assert.equal(storage.get(service.storageKey), local);
    assert.equal(reads, 0);
    assert.equal(JSON.stringify(page.data), snapshot);
  }
});

test("a changed record requires a fresh review even while the page stays visible", async () => {
  for (const original of [local, { state: "broken" }]) {
    const { load, service, storage } = session(offline);
    const key = service.storageKey;
    storage.set(key, original);
    const page = load("me");
    await settle();
    page.confirmClear();
    storage.set(key, replacement);
    page.clear(tap(page));
    await settle();
    assert.equal(storage.get(key), replacement);
    assert.equal(page.data.item.direction, replacement.direction);
    assert.equal(page.data.confirming, false);
    page.confirmClear();
    page.clear(tap(page));
    assert.equal(storage.has(key), false);
  }
});

test("a failed verification preserves local data and a damaged record can still be removed", async (t) => {
  const { load, service, storage } = session(offline);
  const key = service.storageKey;
  storage.set(key, { state: "broken" });
  const page = load("me");
  await settle();
  assert.ok(page.data.issue);
  page.confirmClear();
  const read = t.mock.method(storage, "get", unavailable);
  page.clear(tap(page));
  assert.equal(storage.has(key), true);
  assert.ok(page.data.issue);
  read.mock.restore();
  page.clear(tap(page));
  assert.equal(storage.has(key), false);
  assert.equal(page.data.cleared, true);
});

test("leaving during a local read discards its result or alert and allows a fresh visit", async () => {
  for (const fail of [true, false]) {
    const { wx, storage, service, load, alerts } = session(offline);
    storage.set(service.storageKey, local);
    const get = wx.getStorageSync;
    if (fail) wx.getStorageSync = unavailable;
    const page = load("me");
    page.onHide();
    await settle();
    assert.equal(page.data.item, null);
    assert.equal(page.data.issue, "");
    assert.deepEqual(alerts, []);
    wx.getStorageSync = get;
    storage.set(service.storageKey, replacement);
    page.onShow();
    await settle();
    assert.equal(page.data.item.direction, replacement.direction);
  }
});
