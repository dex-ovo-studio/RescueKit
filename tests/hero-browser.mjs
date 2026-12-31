// Real playback with local, generated media. Keep both builds out of the user's dist.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";
import { createApp } from "../server/main.ts";
import { config } from "../tools/config.mjs";
import { mobileBrand } from "./mini-runtime.mjs";
import { checkCover } from "./cover-contrast.mjs";
import { readyImages, staticPath } from "./web-resources.mjs";

async function film(page, width, height) {
  const bytes = await page.evaluate(
    async ([width, height]) => {
      const canvas = Object.assign(document.createElement("canvas"), {
        width,
        height,
      });
      const ctx = canvas.getContext("2d");
      const stream = canvas.captureStream(24);
      const recorder = new MediaRecorder(stream, {
        mimeType: "video/webm;codecs=vp8",
      });
      const chunks = [];
      const slices = 8;
      const period = 65;
      let frame = 0;
      const paint = setInterval(() => {
        // Bright frames exercise the text overlay as well as playback.
        ctx.fillStyle = frame++ % 2 ? "#fff" : "#fafafa";
        ctx.fillRect(0, 0, width, height);
      }, period);
      let deadline;
      try {
        await new Promise((resolve, reject) => {
          deadline = setTimeout(
            () => reject(new Error("Video recording timed out")),
            8000,
          );
          // A cold encoder can still be starting after eight canvas paints.
          // Wait for encoded data and keep the final chunk emitted on stop.
          recorder.ondataavailable = ({ data }) => {
            if (!data.size) return;
            chunks.push(data);
            if (chunks.length === slices) recorder.stop();
          };
          recorder.onstop = resolve;
          recorder.onerror = () => reject(new Error("Video recording failed"));
          recorder.start(period);
        });
      } finally {
        clearTimeout(deadline);
        clearInterval(paint);
        stream.getTracks().forEach((track) => track.stop());
      }
      if (chunks.length < slices) throw new Error("Incomplete video recording");
      return [...new Uint8Array(await new Blob(chunks).arrayBuffer())];
    },
    [width, height],
  );
  return Buffer.from(bytes);
}

const cwd = process.cwd();
const dir = mkdtempSync(resolve(".test-hero-"));
const executablePath =
  process.env.BROWSER_PATH ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find(existsSync);
let browser, server;
try {
  const cfg = config();
  // Exercise the original shared stills when no website overrides are configured.
  delete cfg.webImages;
  cfg.demo = true;
  cfg.features.apply = true;
  cfg.heroVideo = { wide: "coast.webm", portrait: "tall.webm" };
  // Copy only the required stills, even if private clips exist locally.
  for (const item of [
    "apps",
    "configs/media/" + cfg.logo,
    "configs/media/" + cfg.hero,
    "configs/media/" + cfg.teamImage,
    "tools",
    "server",
    "package.json",
    "tsconfig.json",
    "LICENSE",
    "NOTICE",
    "THIRD_PARTY_NOTICES.txt",
  ])
    cpSync(item, join(dir, item), { recursive: true });
  symlinkSync(
    resolve("node_modules"),
    join(dir, "node_modules"),
    process.platform === "win32" ? "junction" : "dir",
  );
  process.chdir(dir);
  browser = await chromium.launch({
    executablePath,
    args: ["--disable-background-networking"],
  });
  const studio = await browser.newPage();
  writeFileSync("configs/media/coast.webm", await film(studio, 96, 54));
  writeFileSync("configs/media/tall.webm", await film(studio, 54, 96));
  await studio.close();
  writeFileSync("configs/brand.json", JSON.stringify(cfg));
  execFileSync(process.execPath, ["tools/build.mjs"], { stdio: "inherit" });
  const { heroVideo, ...mobile } = cfg;
  assert.deepEqual(mobileBrand(), mobile);
  assert.doesNotMatch(
    readFileSync("dist/miniprogram/brand.js", "utf8"),
    /"heroVideo"|(?:coast|tall|intro-wide|intro-portrait)\.webm/,
  );
  assert.ok(
    !readdirSync("dist/miniprogram", { recursive: true }).some((file) =>
      /\.(webm|mp4)$/i.test(file),
    ),
  );

  server = createApp({
    cfg: JSON.parse(readFileSync("dist/runtime.json", "utf8")),
    dbPath: ":memory:",
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const root = "http://127.0.0.1:" + server.address().port;
  const desktop = { width: 1280, height: 720 },
    phone = { width: 390, height: 844 };
  const errors = [];
  for (const mode of ["desktop", "portrait", "reduce", "saveData", "broken"]) {
    const portrait = mode === "portrait";
    let broken = mode === "broken";
    const p = await browser.newPage({
      viewport: portrait ? phone : desktop,
      reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(8000);
    p.on("pageerror", () => errors.push("Page error"));
    const media = new Set();
    await p.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== root) {
        errors.push("External request");
        return route.abort();
      }
      if (
        route.request().resourceType() === "media" ||
        /\.(webm|mp4)$/.test(url.pathname)
      ) {
        media.add(staticPath(root, url.href) ?? "resource");
        if (broken)
          return route.fulfill({
            contentType: "video/webm",
            body: "invalid movie",
          });
      }
      return route.continue();
    });
    if (mode === "saveData")
      await p.addInitScript(() => {
        Object.defineProperty(navigator.connection, "saveData", {
          value: true,
        });
      });
    const settle = () =>
      p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
    if (mode === "desktop" && cfg.features.news && cfg.news.length) {
      await p.goto(root + "/#news/" + cfg.news[0].id + "/read");
      await p.locator("article h1:focus").waitFor();
      await readyImages(p);
      await settle();
      assert.equal(await p.locator(".hero video").count(), 0);
      assert.equal(media.size, 0, "A shared article must not fetch the film");
      await p.goto("about:blank");
    }
    await p.goto(root);
    const video = p.locator(".hero video");
    const play = p.locator('.hero .heroPlayback[aria-label="播放背景视频"]');
    const pause = p.locator('.hero .heroPlayback[aria-label="暂停背景视频"]');
    if (broken || mode === "reduce" || mode === "saveData") {
      await play.waitFor();
      await settle();
      assert.deepEqual([...media], broken ? ["/intro-wide.webm"] : []);
      assert.ok(
        await video.evaluate(
          (v) => v.paused && !v.checkVisibility({ opacityProperty: true }),
        ),
      );
      assert.match(
        await p
          .locator(".heroScene")
          .evaluate((el) => getComputedStyle(el).backgroundImage),
        /\/ridge\.jpg/,
      );
      await checkCover(p);
      broken = false;
      await play.click();
    }
    const playing = async (tall = portrait) => {
      await pause.waitFor();
      try {
        await p.waitForFunction(
          (width) => {
            const v = document.querySelector(".hero video");
            return (
              v?.videoWidth === width &&
              !v.paused &&
              v.currentTime > 0 &&
              v.checkVisibility({ opacityProperty: true })
            );
          },
          tall ? 54 : 96,
        );
      } catch (cause) {
        const state = await video.evaluate((v) => ({
          width: v.videoWidth,
          ready: v.readyState,
          paused: v.paused,
          error: v.error?.code,
          hidden: document.hidden,
        }));
        throw new Error(mode + " playback " + JSON.stringify(state), { cause });
      }
      assert.deepEqual(
        await video.evaluate((v) => [
          v.videoHeight,
          v.muted,
          v.loop,
          v.playsInline,
        ]),
        [tall ? 96 : 54, true, true, true],
      );
    };
    await playing();
    if (mode === "desktop" || portrait) await checkCover(p);
    if (portrait) {
      // Both sides use the tall film, but the caption and shading change.
      for (const width of [640, 641]) {
        await p.setViewportSize({ ...phone, width });
        await playing(true);
        await checkCover(p);
      }
    }
    assert.match(
      await p
        .locator(".filmShade")
        .evaluate((el) => getComputedStyle(el).backgroundImage),
      /linear-gradient/,
    );
    assert.deepEqual(
      [...media],
      [portrait ? "/intro-portrait.webm" : "/intro-wide.webm"],
    );

    if (mode === "desktop") {
      const scroll = async (visible) => {
        await p.evaluate(
          (on) =>
            scrollTo({
              top: on ? 0 : document.body.scrollHeight,
              behavior: "instant",
            }),
          visible,
        );
        await settle();
        const bottom = await p
          .locator(".hero")
          .evaluate((el) => el.getBoundingClientRect().bottom);
        assert.equal(bottom > 0, visible);
      };
      await scroll(false);
      await p.waitForFunction(
        () => document.querySelector(".hero video")?.paused,
      );
      await scroll(true);
      await playing();
      await pause.focus();
      await p.keyboard.press("Space");
      await play.waitFor();
      await p.evaluate(() => {
        const mark = () => {
          window.restarted = true;
        };
        document.addEventListener("play", mark, true);
      });
      await scroll(false);
      await scroll(true);
      await p.locator(".hero .buttons button").first().click();
      await p.waitForURL("**/#apply");
      await video.waitFor({ state: "detached" });
      await p.goBack();
      await play.waitFor();
      await settle();
      assert.equal(await video.getAttribute("src"), null);
      await p.setViewportSize(phone);
      await settle();
      assert.ok(await video.evaluate((v) => !window.restarted && v.paused));
      await play.click();
      await playing(true);
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Hero playback OK",
    browser.version(),
    "desktop, portrait, manual pause, reduced motion, saveData and error recovery",
  );
} finally {
  await browser?.close();
  server?.close();
  process.chdir(cwd);
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
