import test from "node:test";
import assert from "node:assert/strict";
import { session } from "./mini-runtime.mjs";

const local = {
  demo: true,
  miniOrigin: "",
  features: { apply: true },
  directions: ["社区科普"],
};
const linked = { ...local, miniOrigin: "https://example.org" };
const event = (value) => ({ detail: { value } });
const input = (p, id, text) =>
  p.edit({ currentTarget: { id }, ...event(text) });
const inputs = {
  nickname: "演示填表人",
  email: "example-user@example.org",
  consent: ["yes"],
};
function expectSummary(p, count, next) {
  const v = p.data.progress;
  assert.equal(v?.count, count);
  assert.equal(v.next, next);
  assert.equal(v.checks.filter((c) => c.ok).length, count);
  assert.equal(v.checks.length, 4);
  assert(!JSON.stringify(p.data).includes(inputs.email));
  assert(!JSON.stringify(p.data).includes(inputs.nickname));
}

test("all 16 valid-field combinations match the existing rules in both modes without submitting", () => {
  for (const cfg of [local, linked])
    for (let mask = 0; mask < 16; mask++) {
      let calls = 0;
      const r = session(cfg, () => {
          calls++;
        }),
        p = r.load("apply");
      input(p, "nickname", mask & 1 ? inputs.nickname : " ");
      input(p, "email", mask & 2 ? inputs.email : "invalid");
      if (mask & 4) p.choose(event("0"));
      p.agree(event(mask & 8 ? ["yes"] : []));
      const errors = r.service.applicationErrors({
        nickname: mask & 1 ? inputs.nickname : " ",
        email: mask & 2 ? inputs.email : "invalid",
        direction: mask & 4 ? cfg.directions[0] : undefined,
        consent: !!(mask & 8),
      });
      const key = Object.keys(errors)[0];
      const next =
        {
          nickname: "昵称",
          email: "联系邮箱",
          direction: "服务方向",
          consent: "资料使用说明",
        }[key] || "";
      expectSummary(p, 4 - Object.keys(errors).length, next);
      assert.equal(calls + r.storage.size + r.nav.length, 0);
      assert.equal(p.data.result, null);
    }
});
test("an erased or rejected field removes its check and valid typing does not repaint repeatedly", () => {
  const r = session(local),
    p = r.load("apply");
  input(p, "nickname", inputs.nickname);
  input(p, "email", inputs.email);
  p.choose(event(0));
  p.agree(event(["yes"]));
  expectSummary(p, 4, "");
  const previous = p.data.progress;
  input(p, "nickname", "虚构称呼");
  assert.equal(p.data.progress, previous);
  input(p, "email", "name@sub.example.org");
  expectSummary(p, 3, "联系邮箱");
  input(p, "email", " " + inputs.email + " ");
  expectSummary(p, 4, "");
  input(p, "nickname", "");
  expectSummary(p, 3, "昵称");
  p.agree(event([]));
  expectSummary(p, 2, "昵称");
  assert.equal(r.storage.size, 0);
});
test("leaving invalidates displayed consent and a stale checkbox cannot restore progress", async () => {
  const r = session(local),
    p = r.load("apply");
  input(p, "nickname", inputs.nickname);
  input(p, "email", inputs.email);
  p.choose(event(0));
  p.agree(event(["yes"]));
  expectSummary(p, 4, "");
  p.onHide();
  p.agree(event(["yes"]));
  p.onShow();
  expectSummary(p, 3, "资料使用说明");
  await p.submit(event(inputs));
  expectSummary(p, 3, "资料使用说明");
  assert.equal(r.storage.size, 0);
  p.agree(event(["yes"]));
  expectSummary(p, 4, "");
  await p.submit(event(inputs));
  assert.equal(r.storage.size, 1);
  p.onHide();
  p.onShow();
  expectSummary(p, 0, "昵称");
});
test("submit rechecks native values and an uncertain result clears the consent check", async () => {
  const calls = [];
  const r = session(linked, (q) => calls.push(q)),
    p = r.load("apply");
  p.choose(event(0));
  p.agree(event(["yes"]));
  await p.submit(event({ ...inputs, email: "incomplete" }));
  expectSummary(p, 3, "联系邮箱");
  assert.equal(calls.length, 0);
  const sent = p.submit(event(inputs));
  calls[0].fail({});
  await sent;
  assert.equal(p.data.uncertain, true);
  expectSummary(p, 3, "资料使用说明");
  p.resume();
  expectSummary(p, 3, "资料使用说明");
  assert.equal(calls.length, 1);
});
test("disabled and unloaded forms ignore new check events", async () => {
  for (const closed of [true, false]) {
    const r = session(closed ? { ...local, features: {} } : local),
      p = r.load("apply");
    if (!closed) p.onUnload();
    input(p, "nickname", inputs.nickname);
    p.choose(event(0));
    p.agree(event(["yes"]));
    await p.submit(event(inputs));
    expectSummary(p, 0, "昵称");
    assert.equal(r.storage.size, 0);
  }
});
