import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";

const launcher = resolve("tools/demo.mjs");
const runtime = JSON.parse(readFileSync("dist/runtime.json", "utf8"));
const assets = ["index.html", "app.js", "app.css", "theme.css"];

async function launch(t, cfg, omit, empty) {
  const cwd = mkdtempSync(resolve(".test-launcher-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const web = join(cwd, "dist/website");
  mkdirSync(web, { recursive: true });
  if (cfg !== undefined) writeFileSync(join(cwd, "dist/runtime.json"), cfg);
  for (const name of assets)
    if (name !== omit)
      writeFileSync(
        join(web, name),
        name === empty ? "" : readFileSync("dist/website/" + name),
      );

  // Exercise the real entry point with piped output. Do not log its stdout.
  const child = spawn(process.execPath, [launcher], {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  const closed = once(child, "close");
  const timer = setTimeout(() => child.kill(), 10000);
  let output = "",
    error = "",
    served;
  child.stderr.on("data", (chunk) => {
    error += chunk;
  });
  try {
    for await (const chunk of child.stdout) {
      output += chunk;
      const url = output.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
      if (url && served === undefined) {
        const response = await fetch(url + "app.js", {
          signal: AbortSignal.timeout(4000),
        });
        served = response.status;
        await response.body?.cancel();
        child.kill();
      }
    }
    const [exit] = await closed;
    if (served && runtime.features.apply && runtime.features.admin) {
      assert.ok(output.includes("private interactive terminal"));
    }
    assert.ok(!output.includes("Temporary demo key:"));
    assert.ok(!existsSync(join(cwd, ".state")));
    return { exit, served, error };
  } finally {
    clearTimeout(timer);
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await closed;
  }
}

const sample = JSON.stringify({ ...runtime, demo: true });
test("demo gives recovery steps when the website build is missing or incomplete", async (t) => {
  for (const args of [
    [undefined],
    ["{"],
    [sample, "app.js"],
    [JSON.stringify({ demo: true })],
    [JSON.stringify({ ...runtime, features: {} })],
    [JSON.stringify({ ...runtime, apiPath: null })],
    [JSON.stringify({ ...runtime, demo: "false" })],
    [sample, null, "index.html"],
  ]) {
    const { exit, served, error } = await launch(t, ...args);
    assert.equal(served, undefined);
    assert.equal(exit, 1);
    assert.ok(error.includes("pnpm run build:web"));
    assert.ok(error.includes("archive"));
    assert.ok(!error.includes(process.cwd()));
  }
});
test("demo declines a live build before opening a listener", async (t) => {
  const { exit, served, error } = await launch(
    t,
    JSON.stringify({ ...runtime, demo: false }),
  );
  assert.equal(exit, 1);
  assert.equal(served, undefined);
  assert.ok(error.includes("demo=true"));
});
test("demo serves the built website without optional media or a persistent database", async (t) => {
  const { served } = await launch(t, sample);
  assert.equal(served, 200);
});
