import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createApp } from "../server/main.ts";
import { config as readConfig, validate } from "../tools/config.mjs";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
function config() {
  const c = readConfig();
  return {
    ...c,
    demo: true,
    features: { ...c.features, apply: true, admin: true },
  };
}
const key = randomBytes(32).toString("hex");
const sample = {
  nickname: "北坡",
  direction: config().directions[0],
  email: "demo@example.org",
  consent: true,
};
export async function start(t, opts = {}) {
  const s = createApp({
    cfg: config(),
    dbPath: ":memory:",
    adminKey: key,
    ...opts,
  });
  s.listen(0, "127.0.0.1");
  await once(s, "listening");
  const base = "http://127.0.0.1:" + s.address().port;
  const close = () => new Promise((resolve) => s.close(resolve));
  if (t) t.after(close);
  const post = async (path, body = {}, auth = false, headers = {}) => {
    const r = await fetch(base + (opts.cfg || config()).apiPath + "/" + path, {
      method: "POST",
      body: JSON.stringify(body),
      headers: {
        "content-type": "application/json",
        ...(auth ? { authorization: "Bearer " + key } : {}),
        ...headers,
      },
    });
    return { code: r.status, ...(await r.json()) };
  };
  return { base, post, close };
}
test("apply, private status, authenticated review, one decision", async (t) => {
  const { post } = await start(t);
  assert.equal((await post("review/list")).code, 401);
  const { receipt } = await post("apply", sample);
  assert.match(receipt, /^[a-f0-9]{48}$/);
  const result = await post("status", { receipt });
  assert.deepEqual(Object.keys(result).sort(), [
    "code",
    "created",
    "direction",
    "state",
  ]);
  assert.equal(result.state, "pending");
  const { rows } = await post("review/list", {}, true);
  assert.equal(rows[0].nickname, sample.nickname);
  assert.equal(rows[0].digest, undefined);
  assert.equal(
    (await post("review/decide", { id: 1, state: "accepted" })).code,
    401,
  );
  assert.equal(
    (await post("review/decide", { id: 1, state: "accepted" }, true)).ok,
    true,
  );
  assert.equal(
    (await post("review/decide", { id: 1, state: "declined" }, true)).code,
    409,
  );
  assert.equal((await post("status", { receipt })).state, "accepted");
  assert.equal((await post("status", { receipt: "wrong" })).code, 404);
});
test("invalid consent, demo domain, disabled features, origin, size and media type", async (t) => {
  const { post, base } = await start(t, { adminKey: undefined });
  for (const patch of [
    { consent: false },
    { email: "test@example.com" },
    { direction: "" },
    { nickname: "  " },
    { nickname: 7 },
  ])
    assert.equal((await post("apply", { ...sample, ...patch })).code, 400);
  assert.equal((await post("review/list")).code, 404);
  assert.equal(
    (await post("apply", sample, false, { origin: "https://example.org" }))
      .code,
    403,
  );
  assert.equal(
    (await post("apply", sample, false, { "content-type": "text/plain" })).code,
    415,
  );
  assert.equal((await post("apply", { v: "a".repeat(4097) })).code, 413);
  for (const path of [
    "/runtime.json",
    "/configs/brand.json",
    "/.state/demo.sqlite",
    "/app.js.map",
    "/server/main.ts",
  ]) {
    assert.equal((await fetch(base + path)).status, 404);
  }
  const cfg = config();
  cfg.features.apply = false;
  const off = await start(t, { cfg });
  assert.equal((await off.post("apply", sample)).code, 404);
  assert.throws(() =>
    createApp({ cfg, dbPath: ":memory:", adminKey: "too-short" }),
  );
  assert.throws(() =>
    createApp({ cfg: { ...cfg, demo: false }, dbPath: ":memory:" }),
  );
});
test("persistence, paging and rate cap", async (t) => {
  const dir = mkdtempSync(".test-db-");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dbPath = join(dir, "data.db");
  const server = await start(null, { dbPath });
  let receipt;
  try {
    for (let i = 0; i < 51; i++)
      ({ receipt } = await server.post("apply", sample));
    const batch = await server.post("review/list", {}, true);
    assert.equal(batch.rows.length, 50);
    assert.equal(batch.more, true);
    assert.equal(
      (await server.post("review/list", { before: batch.rows.at(-1).id }, true))
        .rows.length,
      1,
    );
  } finally {
    await server.close();
  }
  const next = await start(null, { dbPath, limit: 1 });
  try {
    assert.equal((await next.post("status", { receipt })).state, "pending");
    assert.equal((await next.post("status", { receipt })).code, 429);
  } finally {
    await next.close();
  }
});
test("brand validation and custom API prefix", async (t) => {
  const cfg = config();
  for (const patch of [
    { color: "red;" },
    { logo: "../other.png" },
    { miniOrigin: "http://example.org" },
    { apiPath: "//other" },
    { unlisted: true },
    { directions: [] },
  ])
    assert.throws(() => validate({ ...cfg, ...patch }));
  const custom = validate({
    ...cfg,
    name: "Example Club",
    apiPath: "/volunteer",
    color: "#01544d",
  });
  const { post } = await start(t, { cfg: custom });
  assert.equal((await post("apply", sample)).code, 200);
});
