import assert from "node:assert/strict";

export async function checkReceiptLookup(browser, root, cfg) {
  const p = await browser.newPage({ viewport: { width: 320, height: 640 } });
  p.setDefaultTimeout(4500);
  const endpoint = root + cfg.apiPath + "/status";
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  try {
    await p.clock.install();
    await p.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === root)
        return route.continue();
      errors.push("External request");
      return route.abort();
    });
    await p.goto(root + "/#status");
    const input = p.locator("[name=receipt]");
    const alert = p.locator("main [role=alert]");
    const result = p.locator(".receiptResult");
    const submit = () => input.press("Enter");
    const reply = async (options) => {
      await p.route(endpoint, (route) => route.fulfill(options), { times: 1 });
      await submit();
    };
    const held = async () => {
      const next = Promise.withResolvers();
      await p.route(endpoint, (route) => next.resolve(route), { times: 1 });
      await submit();
      await p.locator("form[aria-busy=true]").waitFor();
      return next.promise;
    };

    // Use a synthetic, unknown receipt against the real in-memory service.
    const value = "a".repeat(48);
    const posts = [];
    p.on("request", (request) => {
      if (request.method() === "POST") posts.push(request.url() === endpoint);
    });
    await input.fill("short");
    await submit();
    await alert.filter({ hasText: "48 位" }).waitFor();
    assert.deepEqual(posts, []);
    await input.fill(value);
    await submit();
    await alert.waitFor();
    await p.clock.fastForward(5000);
    assert.match(await alert.innerText(), /未找到/);
    assert.equal(await result.count(), 0);
    assert.ok(!(await p.locator("body").innerText()).includes(value));
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await input.fill("b".repeat(48));
    assert.equal(await alert.count(), 0);

    // Malformed and unavailable services must not look like a missing record.
    for (const failure of [
      { status: 404, json: { error: "route missing" } },
      { status: 502, contentType: "text/html", body: "gateway" },
      { status: 200, json: { state: "pending", direction: {}, created: 1 } },
    ]) {
      await reply(failure);
      await alert.filter({ hasText: "暂时无法查询" }).waitFor();
      assert.equal(await result.count(), 0);
      assert.ok(await input.isEnabled());
    }
    await reply({ status: 429, json: { error: "slow down" } });
    await alert.filter({ hasText: "查询过于频繁" }).waitFor();
    const stalled = await held();
    await p.clock.fastForward(16000);
    await alert.filter({ hasText: "暂时无法查询" }).waitFor();
    await stalled.abort();
    assert.ok(await input.isEnabled());
    await reply({
      status: 200,
      json: {
        state: "pending",
        direction: cfg.directions[0],
        created: Date.UTC(2026, 0, 1),
      },
    });
    await result.waitFor();
    assert.equal(await alert.count(), 0);

    const late = await held();
    await p.goto(root + "/#apply");
    await p.locator("[name=nickname]").waitFor();
    await late.fulfill({ status: 503, json: { error: "late lookup error" } });
    await p.clock.runFor(100);
    assert.equal(await p.locator("#toast").textContent(), "");
    assert.equal(await alert.count(), 0);
    assert.ok(posts.every(Boolean));
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
