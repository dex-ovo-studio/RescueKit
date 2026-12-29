import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { session } from "./mini-runtime.mjs";

const offline = {
  demo: true,
  miniOrigin: "",
  features: { apply: true },
  directions: ["社区科普"],
};
const connected = { ...offline, miniOrigin: "https://example.org" };
const value = (x) => ({ detail: { value: x } });
const input = (page, id, text) =>
  page.edit({ currentTarget: { id }, ...value(text) });
const fields = value({
  nickname: "小河",
  email: "sample@example.org",
  consent: ["yes"],
});

function setup(config = offline) {
  const calls = [],
    notices = [],
    removed = [];
  const runtime = session(config, (q) => calls.push(q));
  runtime.wx.enableAlertBeforeUnload = (q) => notices.push(q);
  runtime.wx.disableAlertBeforeUnload = (q) => removed.push(q);
  const page = runtime.load("apply");
  return { ...runtime, page, calls, notices, removed };
}

test("typing arms a leave warning once without retaining text, clearing both fields disarms it", () => {
  const { page, notices, removed, storage, calls } = setup();
  assert.equal(notices.length, 0);
  input(page, "nickname", "小");
  input(page, "nickname", "小河");
  input(page, "email", "sample@example.org");
  assert.equal(notices.length, 1);
  assert.match(notices[0].message, /离开/);
  assert.doesNotMatch(
    JSON.stringify([page, notices]),
    /小河|sample@example.org/,
  );
  input(page, "email", "");
  assert.equal(removed.length, 0);
  input(page, "nickname", "");
  assert.equal(removed.length, 1);
  notices[0].fail({});
  assert.equal(page.data.leaveHint, "");
  assert.equal(storage.size + calls.length, 0);
});

test("checkbox, picker and local completion each follow the current work", async () => {
  const { page, notices, removed, storage } = setup();
  page.agree(value(["yes"]));
  page.agree(value([]));
  assert.equal(notices.length, 1);
  assert.equal(removed.length, 1);
  page.choose(value(0));
  page.agree(value(["yes"]));
  assert.equal(notices.length, 2);
  await page.submit(fields);
  assert.equal(removed.length, 2);
  assert.equal(page.data.result.state, "local");
  assert.equal(page.data.leaveHint, "");
  assert.equal(storage.size, 1);
  assert.deepEqual(
    { ...[...storage.values()][0] },
    { direction: "社区科普", state: "local" },
  );
  page.onHide();
  page.onShow();
  assert.equal(notices.length, 2);
});

test("older hosts, declined capability and throwing hosts explain unsaved edits on the page", () => {
  for (const method of ["missing", "cannot", "throw", "callback"]) {
    const { page, wx, notices, calls, storage } = setup();
    if (method === "missing") delete wx.disableAlertBeforeUnload;
    if (method === "cannot") wx.canIUse = () => false;
    if (method === "throw")
      wx.enableAlertBeforeUnload = () => {
        throw Error("host");
      };
    if (method === "callback")
      wx.enableAlertBeforeUnload = (q) => q.fail({ errMsg: "host" });
    input(page, "nickname", "小河");
    assert.match(page.data.leaveHint, /离开/);
    assert.doesNotMatch(page.data.leaveHint, /host|小河/);
    input(page, "nickname", "");
    assert.equal(page.data.leaveHint, "");
    assert.equal(notices.length + calls.length + storage.size, 0);
  }
});

test("a previous visit and late callbacks cannot change the new warning or an unloaded form", () => {
  const { page, notices, removed } = setup();
  page.choose(value(0));
  page.onHide();
  page.choose(value(1));
  page.onShow();
  assert.equal(notices.length, 2);
  notices[0].fail({});
  assert.equal(page.data.leaveHint, "");
  page.onUnload();
  const snapshot = JSON.stringify(page.data);
  notices.at(-1).fail({});
  input(page, "email", "sample@example.org");
  assert.equal(JSON.stringify(page.data), snapshot);
  assert.equal(removed.length, 0);
});

test("interrupted replies wait for a tap regardless of which comes first, return or reply", async () => {
  for (const arrival of ["away", "returned", "twice"]) {
    const { page, calls, storage, notices, removed } = setup(connected);
    page.choose(value(0));
    page.agree(value(["yes"]));
    const pending = page.submit(fields);
    page.onHide();
    if (arrival !== "away") page.onShow();
    if (arrival === "twice") {
      page.onHide();
      page.onShow();
    }
    const receipt = randomBytes(24).toString("hex");
    calls[0].success({ statusCode: 200, data: { state: "pending", receipt } });
    await pending;
    if (arrival === "away") page.onShow();
    assert.equal(page.data.waitingReceipt, true);
    assert.equal(JSON.stringify(page.data).includes(receipt), false);
    assert.match(notices.at(-1).message, /回执/);
    await page.submit(fields);
    assert.equal(calls.length, 1);
    page.reveal();
    assert.equal(page.data.result.receipt === receipt, true);
    assert.equal(removed.length, 1);
    page.onHide();
    page.onShow();
    page.reveal();
    assert.equal(JSON.stringify(page.data).includes(receipt), false);
    assert.equal(storage.size, 0);
  }
});

test("uncertain submission keeps a warning until the visitor checks and submits separately", async () => {
  const { page, calls, notices, removed } = setup(connected);
  page.choose(value(0));
  page.agree(value(["yes"]));
  const pending = page.submit(fields);
  calls[0].fail({});
  await pending;
  assert.equal(page.data.uncertain, true);
  assert.match(notices.at(-1).message, /核对/);
  assert.equal(removed.length, 0);
  page.resume();
  await page.submit(fields);
  assert.equal(calls.length, 1);
  page.agree(value(["yes"]));
  const retry = page.submit(fields);
  calls[1].success({
    statusCode: 200,
    data: { state: "pending", receipt: randomBytes(24).toString("hex") },
  });
  await retry;
  assert.equal(page.data.waitingReceipt, false);
  assert.equal(removed.length, 1);
});

test("a rejected refresh cannot orphan a warning already enabled by the host", async () => {
  const { page, wx, notices, removed } = setup();
  page.choose(value(0));
  assert.equal(notices.length, 1);
  page.onHide();
  wx.enableAlertBeforeUnload = (q) => q.fail({});
  page.onShow();
  assert.match(page.data.leaveHint, /离开/);
  page.agree(value(["yes"]));
  await page.submit(fields);
  assert.equal(page.data.result.state, "local");
  assert.equal(removed.length, 1);
  assert.equal(page.data.leaveHint, "");
});

test("a failed local write remains editable and an uncertain request never retries on return", async () => {
  const local = setup();
  local.page.choose(value(0));
  local.wx.setStorageSync = () => {
    throw Error("full");
  };
  await local.page.submit(fields);
  assert.match(local.page.data.issue, /保存失败/);
  assert.equal(local.removed.length + local.storage.size, 0);
  assert.equal(local.notices.length, 1);
  const { page, calls, removed, storage } = setup(connected);
  page.choose(value(0));
  const pending = page.submit(fields);
  page.onHide();
  calls[0].fail({});
  await pending;
  page.resume();
  page.onShow();
  await page.submit(fields);
  assert.equal(page.data.uncertain, true);
  assert.equal(calls.length, 1);
  assert.equal(removed.length + storage.size, 0);
});

test("disabled intake and stale events never arm a warning", async () => {
  const { page, notices, calls, storage } = setup({ ...offline, features: {} });
  input(page, "nickname", "小河");
  page.agree(value(["yes"]));
  page.choose(value(0));
  await page.submit(fields);
  assert.equal(notices.length + calls.length + storage.size, 0);
});

test("retry a failed native cleanup only on return and ignore callbacks for older edits", () => {
  for (const mode of ["throw", "callback", "hidden"]) {
    const { page, wx, notices } = setup();
    const jobs = [];
    wx.disableAlertBeforeUnload = (request) => {
      jobs.push(request);
      if (mode === "throw" && jobs.length === 1) throw Error("unsupported");
    };
    input(page, "nickname", "小河");
    input(page, "nickname", "");
    if (mode === "callback") jobs[0].fail({});
    page.onHide();
    if (mode === "hidden") jobs[0].fail({});
    assert.equal(jobs.length, 1);
    page.onShow();
    assert.equal(jobs.length, 2);
    page.onHide();
    page.onShow();
    assert.equal(jobs.length, 2);
    input(page, "nickname", "小河");
    jobs[1].fail({});
    assert.equal(notices.length, 2);
    assert.equal(page.data.leaveHint, "");
    assert.equal(jobs.length, 2);
  }
});

test("blur and confirm cannot update a hidden, locked or discarded screen", async () => {
  const { page, calls } = setup(connected);
  page.choose(value(0));
  const pending = page.submit(fields);
  page.next();
  assert.equal(page.data.focus, "");
  calls[0].success({ statusCode: 400 });
  await pending;
  page.next();
  assert.equal(page.data.focus, "email");
  page.onHide();
  const snapshot = JSON.stringify(page.data);
  const fire = () => {
    page.blur({ currentTarget: { id: "email" } });
    assert.equal(JSON.stringify(page.data), snapshot);
    page.next();
    assert.equal(JSON.stringify(page.data), snapshot);
  };
  fire();
  page.onUnload();
  fire();
});

test("a stale native checkbox cannot authorize an interrupted form even if the earlier change arrived late", async () => {
  for (const config of [offline, connected]) {
    const { page, calls, storage } = setup(config);
    page.choose(value(0));
    page.onHide();
    page.agree(value(["yes"]));
    page.onShow();
    const pending = page.submit(fields);
    assert.equal(calls.length + storage.size, 0);
    await pending;
    assert.ok(page.data.errors.consent);
    page.agree(value(["yes"]));
    const submit = page.submit(fields);
    if (calls.length) calls[0].success({ statusCode: 400 });
    await submit;
    assert.equal(calls.length + storage.size, 1);
  }
});

test("a failed replacement keeps cleanup possible while previous native cancellation is unresolved", () => {
  for (const outcome of ["confirmed", "failed", "late"]) {
    const { page, wx, removed } = setup();
    input(page, "nickname", "小河");
    input(page, "nickname", "");
    assert.equal(removed.length, 1);
    wx.enableAlertBeforeUnload = (job) => job.fail({});
    if (outcome === "confirmed") removed[0].success?.({});
    input(page, "email", "sample@example.org");
    assert.match(page.data.leaveHint, /离开/);
    if (outcome === "failed") removed[0].fail({});
    input(page, "email", "");
    if (outcome === "late") removed[0].fail({});
    page.onHide();
    page.onShow();
    assert.equal(removed.length, outcome === "confirmed" ? 1 : 2);
    assert.equal(page.data.leaveHint, "");
  }
});

test("a blank validation error does not reopen a keyboard after returning", async () => {
  const { page, notices, storage } = setup();
  await page.submit(value({}));
  assert.equal(page.data.focus, "nickname");
  page.onHide();
  page.onShow();
  assert.equal(page.data.focus, "");
  assert.equal(notices.length + storage.size, 0);
});
