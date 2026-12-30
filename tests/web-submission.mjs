import assert from "node:assert/strict";

// Give the failed network requests their own page, with no external traffic.
export async function checkSubmission(browser, root, cfg) {
  const p = await browser.newPage({ viewport: { width: 320, height: 720 } });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  const endpoint = root + cfg.apiPath + "/apply";
  let requests = 0;
  let reply;
  try {
    await p.route("**/*", async (route) => {
      const url = route.request().url();
      if (new URL(url).origin !== root) {
        errors.push("External request");
        return route.abort();
      }
      if (url !== endpoint) return route.continue();
      requests++;
      if (requests === 1) {
        // Commit to the local service, then lose only the reply.
        const response = await route.fetch({ maxRetries: 0, maxRedirects: 0 });
        assert.equal(response.status(), 200);
        await response.dispose();
        return route.abort("connectionreset");
      }
      return route.fulfill(reply);
    });
    await p.goto(root + "/#apply");
    const nickname = p.locator("[name=nickname]");
    const email = p.locator("[name=email]");
    const consent = p.locator("[name=consent]");
    const submit = p.getByRole("button", { name: "提交申请", exact: true });
    const warning = p.locator("form [role=alert]");
    const resume = p.getByRole("button", { name: "返回填写" });
    await nickname.fill("山谷");
    await email.fill("sample@example.org");
    await p.locator("select").selectOption(cfg.directions[0]);
    await consent.check();

    const uncertain = async () => {
      const before = requests;
      await submit.click();
      await warning.waitFor();
      await p.locator("form [role=alert]:focus").waitFor();
      assert.equal(
        await p.locator('form a[href^="mailto:"]').count(),
        cfg.features.contact ? 1 : 0,
      );
      assert.match(await warning.innerText(), /无法确认提交结果/);
      assert.equal(await p.locator(".receipt").count(), 0);
      assert.equal(await nickname.inputValue(), "山谷");
      assert.equal(await email.inputValue(), "sample@example.org");
      assert.equal(await consent.isChecked(), true);
      assert.equal(await submit.count(), 0);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await nickname.press("Enter");
      await p.locator("form").evaluate((form) => form.requestSubmit());
      await resume.click();
      await submit.waitFor();
      assert.ok(
        await nickname.evaluate((input) => input === document.activeElement),
      );
      assert.equal(requests, before + 1);
    };

    await uncertain();
    const failures = [
      { status: 502, contentType: "text/html", body: "Bad Gateway" },
      { status: 408, json: { error: "timeout" } },
      { status: 200, contentType: "application/json", body: "{" },
      { status: 200, json: { state: "pending", receipt: "broken" } },
      { status: 200, json: { state: "unknown", receipt: "a".repeat(48) } },
      { status: 503, json: { error: "unavailable" } },
    ];
    for (const failure of failures) {
      reply = failure;
      await uncertain();
    }

    reply = { status: 400, json: { error: "请检查邮箱" } };
    await submit.click();
    await p.locator("#toast").filter({ hasText: "请检查邮箱" }).waitFor();
    assert.ok(await submit.isEnabled());
    assert.equal(await warning.count(), 0);
    assert.equal(requests, failures.length + 2);
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
