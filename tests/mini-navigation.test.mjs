import test from "node:test";
import assert from "node:assert/strict";
import { session } from "./mini-runtime.mjs";
const tap = (view) => ({ currentTarget: { dataset: { view } } });
const value = (data) => ({ detail: { value: data } });
const fields = value({
  nickname: "小河",
  email: "demo@example.org",
  consent: ["yes"],
});
const offline = {
  features: { apply: true, events: true },
  miniOrigin: "",
  demo: true,
};

test("a pending entry ignores duplicate taps, failure gives feedback, retry has its own callback", () => {
  const { wx, load, alerts } = session(offline);
  const moves = [];
  wx.navigateTo = (opts) => moves.push(opts);
  const home = load("home");
  home.open(tap("apply"));
  home.open(tap("apply"));
  assert.equal(moves.length, 1);
  moves[0].fail({});
  assert.equal(alerts.length, 1);
  home.open(tap("me"));
  assert.equal(moves.length, 2);
  moves[0].complete();
  home.open(tap("apply"));
  assert.equal(moves.length, 2);
  moves[1].complete();
  home.open(tap("apply"));
  assert.equal(moves.length, 3);
  home.onHide();
  moves[2].fail({});
  assert.equal(alerts.length, 1);
  home.open(tap("me"));
  assert.equal(moves.length, 3);
  home.onShow();
  home.open(tap("me"));
  assert.equal(moves.length, 4);
  home.onUnload();
  moves[3].fail({});
  assert.equal(alerts.length, 1);
});

test("a synchronous navigation failure releases the lock and cannot open a disabled page", () => {
  const { load, wx, alerts, nav } = session({ ...offline, features: {} });
  const home = load("home"),
    original = wx.navigateTo;
  wx.navigateTo = () => {
    throw Error("platform failure");
  };
  home.open(tap("apply"));
  assert.equal(alerts.length, 0);
  home.open(tap("me"));
  assert.equal(alerts.length, 1);
  wx.navigateTo = original;
  home.open(tap("me"));
  assert.deepEqual(nav, ["/pages/me/index"]);
});

test("a completed application goes back to the originating record or replaces its result", async () => {
  for (const route of ["pages/me/index", "pages/home/index"]) {
    const { load, wx, stack, nav } = session(offline);
    stack.push({ route }, { route: "pages/apply/index" });
    wx.navigateBack = ({ delta }) => nav.push("back-" + delta);
    wx.redirectTo = ({ url }) => nav.push("replace-" + url);
    const screen = load("apply");
    screen.choose(value(0));
    screen.agree(value(["yes"]));
    await screen.submit(fields);
    assert.equal(screen.data.result.state, "local");
    screen.open(tap("me"));
    screen.open(tap("me"));
    assert.deepEqual(
      nav,
      route === "pages/me/index" ? ["back-1"] : ["replace-/pages/me/index"],
    );
  }
});

test("returning keeps the chosen direction, requires a new confirmation and never silently saves", async () => {
  const { load, storage } = session(offline);
  const screen = load("apply");
  screen.choose(value(0));
  screen.agree(value(["yes"]));
  screen.onHide();
  screen.agree(value(["yes"]));
  await screen.submit(fields);
  assert.equal(storage.size, 0);
  screen.onShow();
  assert.equal(screen.data.choice, 0);
  assert.equal(screen.data.consent, false);
  assert.equal(screen.data.reconfirm, true);
  await screen.submit(fields);
  assert(screen.data.errors.consent);
  assert.equal(storage.size, 0);
  screen.agree(value(["yes"]));
  assert(!screen.data.errors.consent);
  screen.agree(value([]));
  await screen.submit(fields);
  assert.equal(storage.size, 0);
  screen.agree(value(["yes"]));
  await screen.submit(fields);
  assert.equal(storage.size, 1);
});
