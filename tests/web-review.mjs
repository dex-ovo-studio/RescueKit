import assert from "node:assert/strict";

export async function checkReviewVisit(browser, root, key, apiPath) {
  for (const width of [320, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: 760 },
      locale: "zh-CN",
      reducedMotion: "reduce",
    });
    const faults = [];
    const held = Promise.withResolvers();
    const finished = Promise.withResolvers();
    try {
      page.setDefaultTimeout(5000);
      page.on("pageerror", (e) => faults.push(e.name));
      await page.route("**/*", (r) =>
        new URL(r.request().url()).origin === root ? r.continue() : r.abort(),
      );
      await page.goto(root + "/#admin");
      const field = page.locator("[name=key]");
      const button = (name) => page.getByRole("button", { name, exact: true });
      await field.fill(key);
      await button("显示密钥").click();
      assert.equal(await field.getAttribute("type"), "text");
      await button("隐藏密钥").click();
      assert.equal(await field.getAttribute("type"), "password");
      const endpoint = root + apiPath + "/review/list";
      await page.route(
        endpoint,
        (r) => r.fulfill({ status: 401, body: "Unavailable" }),
        { times: 1 },
      );
      await button("进入审核工作台").click();
      await page.getByRole("alert").filter({ hasText: "重新输入" }).waitFor();
      await page.locator("[name=key]:focus").waitFor();
      assert.equal(await field.inputValue(), "");
      await field.fill(key);
      await page.route(
        endpoint,
        async (r) => {
          await held.promise;
          try {
            await r.fulfill({
              json: { error: "Late desk failure" },
              status: 503,
            });
          } catch {
            /* The page is expected to cancel the read. */
          } finally {
            finished.resolve();
          }
        },
        { times: 1 },
      );
      const waiting = page.waitForRequest(endpoint);
      await field.press("Enter");
      await waiting;
      await page.locator(".brand[href='#home']").first().click();
      await page.locator(".hero").waitFor();
      held.resolve();
      await finished.promise;
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      assert.equal(await page.locator("#toast").innerText(), "");
      await page.goto(root + "/#admin");
      assert.equal(await field.inputValue(), "");
      await page.route(
        endpoint,
        (r) =>
          r.fulfill({ json: { error: "Simulated busy server" }, status: 503 }),
        { times: 1 },
      );
      await field.fill(key);
      await field.press("Enter");
      await page
        .getByRole("alert")
        .filter({ hasText: "暂时无法读取申请" })
        .waitFor();
      assert.equal(await page.locator("#toast").innerText(), "");
      await field.press("Enter");
      await page.locator(".reviewDesk h1:focus").waitFor();
      assert.equal(
        await page.locator(".desk aside [aria-pressed=true]").count(),
        1,
      );
      await page
        .locator(".desk aside button")
        .filter({ hasText: "待审核" })
        .click();
      assert.match(
        await page.locator(".desk aside [aria-pressed=true]").innerText(),
        /待审核/,
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      let sent = 0;
      await page.route(root + apiPath + "/review/decide", async (r) => {
        sent++;
        await r.fulfill({
          json: { error: "Simulated lost confirmation" },
          status: 503,
        });
      });
      page.on("dialog", (d) => d.accept());
      const accept = button("通过").first();
      await accept.click();
      await page
        .getByRole("alert")
        .filter({ hasText: "刷新列表核对" })
        .waitFor();
      assert.equal(await accept.isDisabled(), true);
      await button("刷新列表").click();
      await page
        .locator(".reviewDesk article button:enabled")
        .first()
        .waitFor();
      assert.equal(sent, 1);

      // A denied refresh or decision closes just this visit. Do not replay
      // a decision or carry a filter into a newly authorized visit.
      for (const action of ["刷新列表", "通过"]) {
        const target =
          action === "刷新列表" ? endpoint : root + apiPath + "/review/decide";
        let attempts = 0;
        await page.route(
          target,
          (r) => {
            attempts++;
            return r.fulfill({
              status: 401,
              json: { error: "Access expired" },
            });
          },
          { times: 1 },
        );
        await button(action).first().click();
        await page.locator("[name=key]:focus").waitFor();
        assert.equal(await field.inputValue(), "");
        assert.equal(await field.getAttribute("type"), "password");
        assert.equal(await page.locator(".reviewDesk,.queue").count(), 0);
        assert.match(
          await page.locator(".reviewEntry [role=alert]").innerText(),
          /重新输入/,
        );
        assert.equal(await page.locator("#toast").innerText(), "");
        await field.fill(key);
        await field.press("Enter");
        await page.locator(".reviewDesk h1:focus").waitFor();
        assert.match(
          await page.locator(".desk aside [aria-pressed=true]").innerText(),
          /全部/,
        );
        assert.equal(attempts, 1);
        assert.equal(sent, 1);
      }
      await button("退出").click();
      await page.locator("[name=key]:focus").waitFor();
      assert.equal(await field.inputValue(), "");
      assert.equal(await field.getAttribute("type"), "password");
      assert.equal(await page.locator(".queue").count(), 0);
      assert.deepEqual(faults, []);
    } finally {
      held.resolve();
      await page.close();
    }
  }
}
