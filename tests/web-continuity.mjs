import assert from "node:assert/strict";

// Hold each POST until after the visitor has left the application page.
// No service credentials, form contents or receipts are written to a report.
export async function checkContinuity(browser, root, cfg) {
  const p = await browser.newPage({ locale: "zh-CN", colorScheme: "dark" });
  p.setDefaultTimeout(5000);
  const endpoint = root + cfg.apiPath + "/apply";
  const errors = [];
  p.on("pageerror", () => errors.push("Page error"));
  let requests = 0;
  let delivery;
  try {
    await p.route("**/*", (route) => {
      const url = route.request().url();
      if (new URL(url).origin !== root) {
        errors.push("External request");
        return route.abort();
      }
      if (url !== endpoint) return route.continue();
      if (++requests !== 1) return route.abort();
      delivery.resolve(route);
    });
    const submit = p.locator('form button[type="submit"]');
    const lookup = p.locator('[name="receipt"]');
    const form = p.locator("form");
    const show = p.getByRole("button", { name: "查看申请回执" });
    const code = p.locator(".receipt");
    const locked = async () => {
      await p.locator("form[aria-busy=true]").waitFor();
      assert.ok(await submit.isDisabled());
      await p.getByRole("status").filter({ hasText: "请等待回执" }).waitFor();
    };
    for (const width of [320, 1440]) {
      await p.setViewportSize({ width, height: 680 });
      for (const outcome of ["away", "back", "lost", "rejected", "reload"]) {
        await p.goto("about:blank");
        await p.goto(root + "/#apply");
        await p.locator("[name=nickname]").fill("Birch");
        await p.locator("[name=email]").fill("birch@example.org");
        await p.locator("select").selectOption(cfg.directions[0]);
        await p.locator("[name=consent]").check();
        requests = 0;
        delivery = Promise.withResolvers();
        const request = p.waitForRequest(endpoint);
        await form.evaluate((el) => {
          el.requestSubmit();
          el.requestSubmit();
        });
        await request;
        await locked();
        const route = await delivery.promise;
        const reply =
          outcome === "rejected"
            ? null
            : await route.fetch({ maxRetries: 0, maxRedirects: 0 });
        if (reply) assert.equal(reply.status(), 200);
        const receipt = reply ? (await reply.json()).receipt : null;
        const privateView = async () => {
          assert.ok(
            await p.evaluate(
              (value) =>
                !JSON.stringify([
                  location.href,
                  history.state,
                  document.title,
                  localStorage,
                  sessionStorage,
                  document.body.innerHTML,
                ]).includes(value),
              receipt,
            ),
          );
        };

        await p.locator('.applicantLinks a[href="#status"]').click();
        await lookup.waitFor();
        if (outcome === "back") {
          await p.goBack();
          await locked();
          assert.ok((await p.locator("[name=nickname]").inputValue()) === "");
          await form.evaluate((el) => el.requestSubmit());
        }

        if (outcome === "lost") await route.abort("connectionreset");
        else if (!reply)
          await route.fulfill({ status: 400, json: { error: "请检查邮箱" } });
        else await route.fulfill({ response: reply });
        await reply?.dispose();
        if (outcome !== "back") {
          const hint =
            outcome === "lost"
              ? "申请待核实"
              : outcome === "rejected"
                ? "申请未受理"
                : "回执待查看";
          await p
            .locator('.applicantLinks a[href="#apply"]')
            .filter({ hasText: hint })
            .waitFor();
          assert.ok((await lookup.inputValue()) === "");
          assert.equal(await p.locator("#toast").textContent(), "");
          assert.equal(await code.count(), 0);
          if (receipt) await privateView();
          await p.goBack();
        }

        if (outcome === "lost") {
          await form.locator("[role=alert]").waitFor();
          assert.equal(await submit.count(), 0);
          await p.getByRole("button", { name: "返回填写" }).click();
          await p.locator("[name=nickname]:focus").waitFor();
        } else if (outcome === "rejected") {
          await p.getByText(/上次申请未被受理/).waitFor();
          assert.ok(await submit.isEnabled());
        } else {
          await show.waitFor();
          assert.equal(await code.count(), 0);
          assert.equal(await submit.count(), 0);
          await privateView();
          if (outcome === "reload") {
            await p.reload();
            await submit.waitFor();
            assert.equal(await show.count(), 0);
            assert.equal(requests, 1);
            await privateView();
            continue;
          }
          await show.press("Enter");
          await p.locator("main:focus .receipt").waitFor();
          assert.ok(
            await code.evaluate((el, expected) => {
              const value = el.textContent;
              const box = el.getBoundingClientRect();
              return (
                value === expected &&
                /^[a-f0-9]{48}$/.test(value) &&
                box.top >= 0 &&
                box.bottom <= innerHeight &&
                !JSON.stringify([
                  location.href,
                  history.state,
                  document.title,
                  localStorage,
                  sessionStorage,
                ]).includes(value)
              );
            }, receipt),
          );
          await p.locator('main a[href="#status"]').click();
          await lookup.waitFor();
          assert.ok((await lookup.inputValue()) === "");
          await p.goBack();
          await submit.waitFor();
          assert.equal(await show.count(), 0);
        }
        assert.equal(await code.count(), 0);
        assert.equal(requests, 1);
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
