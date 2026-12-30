import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { setImmediate as settle } from "node:timers/promises";
import { session } from "./mini-runtime.mjs";

const direction = "社区科普";
const offline = {
  demo: true,
  miniOrigin: "",
  features: { apply: true },
  directions: [direction],
};
const online = { ...offline, miniOrigin: "https://example.org" };
const receipt = randomBytes(24).toString("hex");
const event = (value) => ({ detail: { value } });
const form = event({
  nickname: "  小河  ",
  email: " sample@example.org ",
  consent: ["yes"],
});
const response = { statusCode: 200, data: { state: "pending", receipt } };

test("empty fields stay identified until corrected, without saving a draft", async () => {
  const { load, storage } = session(offline);
  const page = load("apply");
  await page.submit(event({}));
  const errors = () => Object.keys(page.data.errors).sort();
  assert.deepEqual(errors(), ["consent", "direction", "email", "nickname"]);
  assert.equal(page.data.focus, "nickname");
  const edit = (id, value) =>
    page.edit({ currentTarget: { id }, ...event(value) });
  edit("nickname", form.detail.value.nickname);
  page.next();
  page.blur({ currentTarget: { id: "nickname" } });
  assert.equal(page.data.focus, "email");
  edit("email", "sample@service.example.org");
  assert.match(page.data.errors.email, /example\.org/);
  edit("email", form.detail.value.email);
  for (const value of [-1, 1, 0.5, "", null]) page.choose(event(value));
  assert.deepEqual(errors(), ["consent", "direction"]);
  page.choose(event("0"));
  page.agree(event(["yes"]));
  assert.deepEqual(errors(), []);
  page.agree(event([]));
  await page.submit(event({ ...form.detail.value, consent: [] }));
  assert.deepEqual(errors(), ["consent"]);
  assert.equal(storage.size, 0);
  assert.equal(JSON.stringify(page.data).includes("sample@example.org"), false);
});

test("page and service reject invalid fields before a request", async () => {
  const calls = [];
  const { load, service } = session(online, (q) => {
    calls.push(q.url);
    q.success(response);
  });
  const page = load("apply");
  page.choose(event(0));
  for (const patch of [
    { nickname: " " },
    { nickname: "x".repeat(33) },
    { nickname: "x\u0000" },
    { email: "sample" },
    { email: "sample@service.example.org" },
    { email: "x".repeat(120) + "@example.org" },
    { consent: "yes" },
  ]) {
    await page.submit(event({ ...form.detail.value, ...patch }));
    assert.ok(Object.keys(page.data.errors).length);
    await assert.rejects(
      service.apply({
        nickname: "小河",
        email: "sample@example.org",
        direction,
        consent: true,
        ...patch,
      }),
    );
  }
  assert.deepEqual(calls, []);
});

test("only a connected service outside demo mode can use a different email domain", () => {
  const data = {
    nickname: "小河",
    email: "sample@service.example.org",
    direction,
    consent: true,
  };
  for (const settings of [offline, online, { ...offline, demo: false }])
    assert.ok(session(settings).service.applicationErrors(data).email);
  const live = session({ ...online, demo: false });
  assert.equal(live.service.applicationErrors(data).email, undefined);
});

test("pending and completed submissions ignore extra taps and disclose a receipt once", async () => {
  const calls = [];
  const { load, storage, nav } = session(online, (q) => calls.push(q));
  const page = load("apply");
  page.choose(event(0));
  const pending = page.submit(form);
  assert.equal(page.data.busy, true);
  await page.submit(form);
  assert.equal(calls.length, 1);
  assert.deepEqual(
    { ...calls[0].data },
    {
      nickname: "小河",
      email: "sample@example.org",
      direction,
      consent: true,
    },
  );
  calls[0].success({
    statusCode: 200,
    data: { ...response.data, extra: "ignored" },
  });
  await pending;
  assert.equal(page.data.result.receipt === receipt, true);
  assert.equal(page.data.result.extra, undefined);
  page.open({ currentTarget: { dataset: { view: "me" } } });
  assert.deepEqual(nav, ["/pages/me/index"]);
  page.onHide();
  assert.equal(JSON.stringify(page.data).includes(receipt), false);
  await page.submit(form);
  assert.equal(calls.length, 1);
  assert.equal(storage.size, 0);
});

test("a receipt received in the background is never rendered before an explicit reveal", async () => {
  for (const leave of ["hide", "unload"]) {
    const calls = [];
    const { load, storage } = session(online, (request) => calls.push(request));
    const page = load("apply");
    page.choose(event(0));
    const pending = page.submit(form);
    page.onHide();
    if (leave === "unload") page.onUnload();
    calls[0].success(response);
    await pending;
    page.reveal();
    assert.equal(JSON.stringify(page.data).includes(receipt), false);
    assert.equal(storage.size, 0);
    if (leave === "unload") {
      assert.equal(page.unseen, null);
      continue;
    }
    assert.equal(page.data.waitingReceipt, true);
    page.onShow();
    assert.equal(JSON.stringify(page.data).includes(receipt), false);
    page.reveal();
    assert.equal(page.data.result.receipt === receipt, true);
    assert.equal(page.data.waitingReceipt, false);
    page.onHide();
    page.onShow();
    page.reveal();
    assert.equal(JSON.stringify(page.data).includes(receipt), false);
    assert.equal(calls.length, 1);
  }
});

test("ambiguous submissions require an explicit return to the form and a new submit", async () => {
  for (const failure of [
    (q) => q.fail({ errMsg: "private detail" }),
    () => {
      throw Error("private detail");
    },
    (q) => q.success({ statusCode: 408 }),
    (q) => q.success({ statusCode: 503, data: { error: "private detail" } }),
    (q) => q.success({ statusCode: 200, data: { state: "pending" } }),
    (q) => q.success({ statusCode: 200, data: { state: "local", receipt } }),
    (q) =>
      q.success({
        statusCode: 200,
        data: { state: "pending", receipt: "bad" },
      }),
  ]) {
    let count = 0;
    const { load, storage } = session(online, (q) => {
      if (++count === 1) failure(q);
      else q.success(response);
    });
    const page = load("apply");
    page.choose(event(0));
    page.agree(event(["yes"]));
    await page.submit(form);
    assert.equal(page.data.result, null);
    assert.equal(page.data.busy, false);
    assert.equal(page.data.uncertain, true);
    assert.equal(page.data.consent, false);
    assert.match(page.data.issue, /核实/);
    assert.doesNotMatch(page.data.issue, /private/);
    await page.submit(form);
    page.resume();
    await page.submit(event({ ...form.detail.value, consent: [] }));
    assert.ok(page.data.errors.consent);
    assert.equal(count, 1);
    page.agree(event(["yes"]));
    await page.submit(form);
    assert.equal(count, 2);
    assert.equal(page.data.result.state, "pending");
    assert.equal(storage.size, 0);
  }
});

test("a rejected application stays editable with a local explanation", async () => {
  const replies = [400, 429, 404];
  const { load } = session(online, (q) =>
    q.success({
      statusCode: replies.shift(),
      data: { error: "private detail" },
    }),
  );
  const page = load("apply");
  page.choose(event(0));
  for (const expected of [/核对/, /稍后/, /未开放/]) {
    await page.submit(form);
    assert.equal(page.data.uncertain, false);
    assert.match(page.data.issue, expected);
    assert.equal(page.data.choice, 0);
  }
});

test("receipt errors stay visible, then the keyboard can retry without storing the receipt", async () => {
  const replies = [
    (q) => q.success({ statusCode: 404, data: { error: "未找到该回执" } }),
    (q) => q.fail({}),
    (q) =>
      q.success({ statusCode: 200, data: { state: "constructor", direction } }),
    (q) => q.success({ statusCode: 200, data: { state: "pending" } }),
    (q) =>
      q.success({
        statusCode: 200,
        data: { state: "accepted", direction, receipt },
      }),
  ];
  const { load, storage } = session(online, (q) => replies.shift()(q));
  const me = load("me");
  await me.lookup(event({ receipt: receipt + "0" }));
  assert.match(me.data.issue, /48/);
  assert.equal(replies.length, 5);
  for (const expected of [/未找到/, /重试/, /重试/, /重试/]) {
    await me.lookup(event({ receipt }));
    assert.match(me.data.issue, expected);
    assert.equal(me.data.item, null);
    me.edit();
    assert.equal(me.data.issue, "");
  }
  await me.lookup(event(" " + receipt + " "));
  assert.deepEqual({ ...me.data.item }, { state: "accepted", direction });
  assert.equal(JSON.stringify(me.data).includes(receipt), false);
  me.clear();
  assert.equal(me.data.item, null);
  assert.equal(storage.size, 0);
});

test("late success and failure cannot restore a hidden or superseded query", async () => {
  const calls = [];
  const { load } = session(online, (q) => calls.push(q));
  const page = load("me");
  const query = () => page.lookup(event({ receipt }));
  const first = query();
  await query();
  assert.equal(calls.length, 1);
  page.clear();
  const second = query();
  calls[0].success({ statusCode: 200, data: { state: "pending", direction } });
  await first;
  assert.equal(page.data.item, null);
  assert.equal(page.data.busy, true);
  page.onHide();
  page.onShow();
  const third = query();
  calls[2].success({ statusCode: 200, data: { state: "declined", direction } });
  await third;
  calls[1].fail({});
  await second;
  assert.equal(page.data.issue, "");
  assert.equal(page.data.item.state, "declined");
  page.onHide();
  assert.equal(page.data.item, null);
  assert.equal(page.data.visible, false);
  page.onShow();
  const retry = query();
  calls[3].success({ statusCode: 200, data: { state: "accepted", direction } });
  await retry;
  await query();
  assert.equal(page.data.item.state, "accepted");
  assert.equal(calls.length, 4);
});

test("hidden and unloaded receipt forms ignore stale keyboard and submit events", async () => {
  for (const leave of ["onHide", "onUnload"]) {
    let requests = 0;
    const { load, storage } = session(online, (q) => {
      requests++;
      q.success({ statusCode: 200, data: { state: "pending", direction } });
    });
    const page = load("me");
    page[leave]();
    const snapshot = JSON.stringify(page.data);
    await page.lookup(event(receipt));
    await page.lookup(event({ receipt }));
    assert.equal(requests, 0);
    page.edit();
    page.confirmClear();
    page.cancelClear();
    page.clear();
    assert.equal(JSON.stringify(page.data), snapshot);
    assert.equal(storage.size, 0);
    if (leave === "onHide") {
      page.onShow();
      await page.lookup(event({ receipt }));
      assert.equal(requests, 1);
      assert.equal(page.data.item.direction, direction);
      page.onHide();
      assert.equal(page.data.item, null);
      assert.equal(JSON.stringify(page.data).includes(receipt), false);
    }
  }
});

test("unloading during a receipt request ignores late success and failure", async () => {
  for (const fail of [true, false]) {
    const calls = [];
    const { load, alerts } = session(online, (q) => calls.push(q));
    const page = load("me");
    const pending = page.lookup(event(receipt));
    page.onUnload();
    const snapshot = JSON.stringify(page.data);
    if (fail) calls[0].fail({});
    else
      calls[0].success({
        statusCode: 200,
        data: { state: "pending", direction },
      });
    await pending;
    assert.equal(JSON.stringify(page.data), snapshot);
    assert.deepEqual(alerts, []);
  }
});

test("local read errors are distinct from empty results, and clearing can be cancelled or retried", async (t) => {
  const { load, service, storage } = session(offline);
  const key = service.storageKey;
  storage.set(key, { state: "pending", direction });
  const me = load("me");
  await settle();
  assert.equal(me.data.item, null);
  assert.ok(me.data.issue);
  storage.set(key, { state: "local", direction, extra: "ignored" });
  await me.lookup();
  assert.equal(me.data.issue, "");
  assert.deepEqual({ ...me.data.item }, { state: "local", direction });
  const button = () => ({
    currentTarget: { dataset: { confirmation: me.data.confirmation } },
  });
  me.confirmClear();
  me.cancelClear(button());
  assert.equal(me.data.confirming, false);
  assert.equal(storage.has(key), true);
  me.confirmClear();
  const remove = t.mock.method(storage, "delete", () => {
    throw Error();
  });
  me.clear(button());
  assert.ok(me.data.issue);
  assert.equal(me.data.confirming, true);
  assert.equal(me.data.item.direction, direction);
  remove.mock.restore();
  me.clear(button());
  assert.equal(me.data.cleared, true);
  assert.equal(me.data.issue, "");
  assert.equal(me.data.item, null);
  assert.equal(storage.size, 0);
});

test("disabled pages cannot submit, query or remove prior local history", async () => {
  for (const options of [offline, online]) {
    let requests = 0;
    const { load, storage, service } = session(
      { ...options, features: {} },
      (q) => {
        requests++;
        q.fail({});
      },
    );
    storage.set(service.storageKey, { direction, state: "local" });
    const page = load("apply");
    page.choose(event(0));
    await page.submit(form);
    const me = load("me");
    await me.lookup(event({ receipt }));
    me.clear();
    assert.equal(me.data.item, null);
    assert.equal(requests, 0);
    assert.equal(storage.has(service.storageKey), true);
    assert.equal(page.data.result, null);
  }
});
