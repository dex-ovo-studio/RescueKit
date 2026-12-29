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
  const remove = t.mock.method(storage, "delete", unavailable);
  page.clear();
  assert.equal(alerts.at(-1), "本机记录清除失败，请重试");
  assert.equal(storage.has(key), true);
  assert.equal(page.data.item.direction, direction);

  remove.mock.restore();
  page.clear();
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
