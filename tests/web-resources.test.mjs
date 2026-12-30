import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { watchResources } from "./web-resources.mjs";

const root = "http://127.0.0.1:4173";
function fixture() {
  const page = Object.assign(new EventEmitter(), {
    waitForFunction: async () => {},
    evaluate: async () => {},
  });
  const errors = [];
  return { page, errors, ready: watchResources(page, root, errors) };
}

test("the next page waits for both outstanding requests for the same image", async () => {
  const { page, ready } = fixture();
  const first = { resourceType: () => "image", url: () => root + "/ridge.jpg" };
  const second = { ...first };
  page.emit("request", first);
  page.emit("request", second);
  let done = false;
  const check = ready().then(() => {
    done = true;
  });
  await setImmediate();
  assert.equal(done, false);
  page.emit("requestfinished", first);
  await setImmediate();
  assert.equal(done, false);
  page.emit("requestfinished", second);
  await check;
  assert.equal(done, true);
});

test("browser failures stay fatal and only report known local assets and statuses", async (t) => {
  const output = t.mock.method(console, "error", () => {});
  const { page, ready, errors } = fixture();
  page.emit("pageerror", new Error("internal message"));
  page.emit("console", {
    type: () => "error",
    location: () => ({ url: root + "/app.js?sample=hidden#fragment" }),
    text: () => "unlisted text net::ERR_NO_BUFFER_SPACE",
  });
  page.emit("response", {
    url: () => root + "/other/mark.png",
    status: () => 503,
  });
  page.emit("requestfailed", {
    url: () => "https://example.org/app.js",
    failure: () => ({ errorText: "net::ERR_FAILED" }),
  });
  page.emit("requestfailed", {
    url: () => root + "/ridge.jpg?variant=hidden",
    failure: () => ({ errorText: "net::ERR_UNLISTED_DETAIL" }),
  });
  await assert.rejects(ready(), { name: "AssertionError" });
  assert.deepEqual(errors, [
    "Page error",
    "Console app.js ERR_NO_BUFFER_SPACE",
    "Response resource HTTP 503",
    "Request resource ERR_FAILED",
    "Request ridge.jpg error",
  ]);
  assert.deepEqual(
    output.mock.calls.map((call) => call.arguments),
    errors.map((error) => [error]),
  );
});

test("a pending tab icon blocks navigation but unrelated requests do not", async () => {
  const { page, ready } = fixture();
  const icon = { resourceType: () => "other", url: () => root + "/mark.png" };
  const another = { ...icon, url: () => root + "/other/mark.png" };
  page.emit("request", icon);
  page.emit("request", another);
  let done = false;
  const check = ready().then(() => {
    done = true;
  });
  await setImmediate();
  assert.equal(done, false);
  page.emit("requestfinished", icon);
  await check;
  assert.equal(done, true);
});
