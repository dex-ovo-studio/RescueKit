import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { resolve } from "node:path";
import test from "node:test";
import { createApp } from "../server/main.ts";
import { config } from "../tools/config.mjs";

const brand = config();
const wide = "/intro-wide.mp4";
const portrait = "/intro-portrait.webm";
const sample = "0123456789";
const clips = { wide: "landscape.mp4", portrait: "vertical.webm" };

async function start(t, heroVideo) {
  // This test file runs in its own process. Keep all files out of the real build.
  const cwd = process.cwd();
  const dir = mkdtempSync(resolve(".test-hero-media-"));
  const server = createApp({
    cfg: { ...brand, demo: true, heroVideo },
    dbPath: ":memory:",
  });
  t.after(async () => {
    await new Promise((done) => server.close(done));
    process.chdir(cwd);
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  process.chdir(dir);
  mkdirSync("dist/website", { recursive: true });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return async (path, { method = "GET", headers, abort = false } = {}) => {
    const req = request({
      host: "127.0.0.1",
      port: server.address().port,
      method,
      path,
      headers,
    });
    const response = once(req, "response");
    req.end();
    const [res] = await response;
    let body = "";
    for await (const chunk of res) {
      if (abort) break;
      body += chunk;
    }
    return { status: res.statusCode, headers: res.headers, body };
  };
}

test("no video configuration leaves stale output inaccessible", async (t) => {
  const get = await start(t);
  for (const path of [wide, portrait]) {
    writeFileSync("dist/website" + path, sample);
    assert.equal((await get(path)).status, 404);
    assert.equal((await get(path, { method: "HEAD" })).status, 404);
  }
});

test("only the configured variant and extension are served on the local host", async (t) => {
  const get = await start(t, { wide: "landscape.webm" });
  for (const path of [wide, portrait, "/intro-wide.webm", "/landscape.webm"])
    writeFileSync("dist/website" + path, sample);
  for (const path of [
    wide,
    portrait,
    "/landscape.webm",
    "/intro-wide.WEBM",
    "/intro-wide%2ewebm",
    "/dir/../intro-wide.webm",
    "/intro-wide.webm/extra",
  ])
    assert.equal((await get(path)).status, 404, path);
  const path = "/intro-wide.webm";
  assert.equal((await get(path, { method: "POST" })).status, 404);
  assert.equal(
    (await get(path, { headers: { host: "example.org" } })).status,
    403,
  );
  assert.equal((await get(path)).body, sample);
});

test("GET and HEAD preserve the shared response headers and video metadata", async (t) => {
  const get = await start(t, clips);
  for (const [path, type] of [
    [wide, "video/mp4"],
    [portrait, "video/webm"],
  ]) {
    writeFileSync("dist/website" + path, sample);
    for (const method of ["HEAD", "GET"]) {
      const { status, headers, body } = await get(path + "?v=1", { method });
      assert.equal(status, 200);
      assert.equal(headers["content-type"], type);
      assert.equal(headers["content-length"], "10");
      assert.equal(headers["accept-ranges"], "bytes");
      assert.equal(headers["x-content-type-options"], "nosniff");
      assert.equal(headers["referrer-policy"], "no-referrer");
      assert.equal(headers["cache-control"], "no-store");
      assert.match(headers["content-security-policy"], /default-src 'self'/);
      assert.equal(body, method === "GET" ? sample : "");
    }
  }
});

test("single, open-ended and suffix ranges use inclusive byte offsets", async (t) => {
  const get = await start(t, clips);
  writeFileSync("dist/website" + wide, sample);
  for (const [range, offsets, expected] of [
    ["0-0", "0-0", "0"],
    ["2-5", "2-5", "2345"],
    ["7-", "7-9", "789"],
    ["8-25", "8-9", "89"],
    ["-2", "8-9", "89"],
    ["-30", "0-9", sample],
  ]) {
    const { status, headers, body } = await get(wide, {
      headers: { range: "bytes=" + range },
    });
    assert.equal(status, 206);
    assert.equal(headers["content-range"], "bytes " + offsets + "/10");
    assert.equal(headers["content-length"], String(expected.length));
    assert.equal(body, expected);
  }
  const head = await get(wide, {
    method: "HEAD",
    headers: { range: "bytes=0-1" },
  });
  assert.equal(head.status, 200);
  assert.equal(head.headers["content-length"], "10");
  assert.equal(head.body, "");
});

test("invalid, multiple and unsatisfiable ranges return 416 without video data", async (t) => {
  const get = await start(t, clips);
  writeFileSync("dist/website" + portrait, sample);
  for (const range of [
    "bytes=-",
    "bytes=-0",
    "bytes=4-1",
    "bytes=10-",
    "bytes=0-1,5-7",
    "bytes=x-1",
  ]) {
    const { status, headers, body } = await get(portrait, {
      headers: { range },
    });
    assert.equal(status, 416, range);
    assert.equal(headers["content-range"], "bytes */10");
    assert.equal(headers["content-length"], "0");
    assert.equal(body, "");
  }
});

test("an empty output has no satisfiable range and can be replaced", async (t) => {
  const get = await start(t, { wide: "wide.webm", portrait: "tall.mp4" });
  const path = "/intro-portrait.mp4";
  writeFileSync("dist/website" + path, "");
  const empty = await get(path);
  assert.equal(empty.status, 200);
  assert.equal(empty.headers["content-length"], "0");
  const suffix = await get(path, { headers: { range: "bytes=-1" } });
  assert.equal(suffix.status, 416);
  assert.equal(suffix.headers["content-range"], "bytes */0");
  writeFileSync("dist/website" + path, sample);
  assert.equal((await get(path)).body, sample);
});

test("missing files, directories and interrupted streams do not stop the server", async (t) => {
  const get = await start(t, clips);
  assert.equal((await get(wide)).status, 404);
  mkdirSync("dist/website" + portrait);
  assert.equal((await get(portrait)).status, 404);
  writeFileSync("dist/website" + wide, Buffer.alloc(2 * 1024 * 1024));
  assert.equal((await get(wide, { abort: true })).status, 200);
  const tail = await get(wide, { headers: { range: "bytes=-1" } });
  assert.equal(tail.status, 206);
  assert.equal(tail.body, "\0");
});
