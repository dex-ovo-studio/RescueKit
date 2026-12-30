import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";

const assets = new Set([
  "/index.html",
  "/app.js",
  "/app.css",
  "/theme.css",
  "/mark.png",
  "/ridge.jpg",
  "/training.jpg",
  "/intro-wide.mp4",
  "/intro-wide.webm",
  "/intro-portrait.mp4",
  "/intro-portrait.webm",
]);

// Never echo a URL, console message, exception, request body or header.
export function staticPath(root, raw) {
  const url = URL.parse(raw);
  return url?.origin === root && assets.has(url.pathname) ? url.pathname : null;
}

function describe(root, raw, status) {
  const name = staticPath(root, raw)?.slice(1) ?? "resource";
  const code =
    typeof status === "number"
      ? "HTTP " + status
      : (/\bnet::(ERR_FAILED|ERR_NO_BUFFER_SPACE|ERR_ABORTED|ERR_CONNECTION_RESET|ERR_CONNECTION_REFUSED|ERR_TIMED_OUT)\b/.exec(
          status,
        )?.[1] ?? "error");
  return name + " " + code;
}

export async function readyImages(page) {
  await page.waitForFunction(() =>
    [...document.images].every((image) => image.complete),
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
    await new Promise(requestAnimationFrame);
  });
}

// The main browsing flow expects no failures. Fault injection uses a separate page.
export function watchResources(page, root, errors) {
  const pending = new Set();
  const events = new EventEmitter();
  const report = (diagnostic) => {
    errors.push(diagnostic);
    // A missing script can prevent the next UI assertion from ever running.
    console.error(diagnostic);
  };
  const finish = (request) => {
    if (pending.delete(request) && !pending.size) events.emit("idle");
  };
  page.on("pageerror", () => report("Page error"));
  page.on("console", (message) => {
    if (message.type() === "error")
      report(
        "Console " + describe(root, message.location().url, message.text()),
      );
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      report("Response " + describe(root, response.url(), response.status()));
  });
  page.on("requestfailed", (request) => {
    report(
      "Request " + describe(root, request.url(), request.failure()?.errorText),
    );
    finish(request);
  });
  page.on("request", (request) => {
    if (
      ["image", "font", "stylesheet", "script"].includes(
        request.resourceType(),
      ) ||
      // Chromium can request the tab icon again after a hash navigation.
      (request.resourceType() === "other" &&
        staticPath(root, request.url()) === "/mark.png")
    )
      pending.add(request);
  });
  page.on("requestfinished", finish);

  return async () => {
    // CSS backgrounds are absent from document.images. Wait for the original
    // requests to finish without fetching a second copy or sleeping.
    await readyImages(page);
    if (pending.size) {
      try {
        await once(events, "idle", { signal: AbortSignal.timeout(5000) });
      } catch {
        for (const request of pending)
          report("Timeout " + (staticPath(root, request.url()) ?? "resource"));
        throw new Error("Foreground resources did not finish");
      }
    }
    assert.deepEqual(errors, []);
  };
}
