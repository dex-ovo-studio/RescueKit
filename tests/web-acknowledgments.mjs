import assert from "node:assert/strict";

// Only run against the temporary, synthetic brand created by tests/brand.mjs.
export async function checkAcknowledgments(browser, root) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    locale: "zh-CN",
  });
  page.setDefaultTimeout(5000);
  const file = root + "/acknowledgments.json";
  const errors = [];
  let requests = 0;
  let fail = false;
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (new URL(url).origin !== root) {
      errors.push("external request");
      return route.abort();
    }
    if (url === file) {
      requests++;
      if (fail)
        return route.fulfill({
          status: 200,
          json: [{ id: "spring", aliases: [{}] }],
        });
    }
    return route.continue();
  });
  const heading = async (title) => {
    await page
      .locator("#thanks-title:focus")
      .filter({ hasText: title })
      .waitFor();
    assert.ok((await page.title()).startsWith(title + " · "));
  };
  const grid = async (expectedRows) => {
    const items = page.locator(".publicAliases li");
    await items.first().waitFor();
    assert.equal(await items.count(), 16);
    assert.equal(await items.first().innerText(), "<Sample & Fern>");
    assert.equal(await items.locator("sample").count(), 0);
    assert.equal(
      await items.evaluateAll(
        (nodes) =>
          new Set(nodes.map((n) => n.getBoundingClientRect().top)).size,
      ),
      expectedRows,
    );
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          Array.from(document.querySelectorAll("main li")).every(
            (n) => n.scrollWidth <= n.clientWidth + 1,
          ),
      ),
    );
  };
  try {
    await page.goto(root);
    await page.locator('footer a[href="#thanks"]').press("Enter");
    await heading("伙伴计划");
    await page.locator('footer a[href="#thanks"]').press("Enter");
    await heading("伙伴计划");
    await page.locator('main a[href="#thanks/projects"]').press("Enter");
    await heading("共创项目");
    assert.equal(await page.locator(".publishedProjects a").count(), 2);
    assert.equal(requests, 0);
    const response = page.waitForResponse(file);
    await page.locator('main a[href="#thanks/project/spring"]').press("Enter");
    await heading("春季 · 社区读图");
    await grid(4);
    const res = await response;
    assert.equal(res.status(), 200);
    assert.match(res.headers()["content-type"], /application\/json/);
    assert.equal(res.headers()["cache-control"], "no-store");
    assert.equal(requests, 1);
    await page.goBack();
    await heading("共创项目");
    await page.goBack();
    await heading("伙伴计划");
    assert.equal(requests, 1);
    await page.setViewportSize({ width: 320, height: 750 });
    await page.goto(root + "/#thanks/project/retired");
    await heading("共创项目");
    assert.equal(requests, 1);
    await page.goto(root + "/#thanks/project/autumn");
    await page.getByText("本期暂无公开署名。").waitFor();
    assert.equal(requests, 2);
    fail = true;
    await page.goto(root + "/#thanks/project/spring");
    const retry = page.getByRole("button", { name: "重试" });
    await retry.waitFor();
    fail = false;
    await retry.click();
    await grid(8);
    assert.equal(requests, 4);
    await page.reload();
    await grid(8);
    await page.getByText("返回共创项目").click();
    await heading("共创项目");
    await page.getByText("返回致谢词").click();
    await heading("伙伴计划");
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
