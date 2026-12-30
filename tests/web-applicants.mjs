import assert from "node:assert/strict";

// Use the existing loopback-only page and in-memory service. Retain field names only.
export async function checkApplicants(p, root, cfg, checkContrast) {
  const posts = [];
  const record = (request) => {
    if (request.method() !== "POST") return;
    const { pathname, search } = new URL(request.url());
    posts.push([
      pathname,
      Boolean(search),
      Object.keys(request.postDataJSON()).sort(),
    ]);
  };
  const page = p.locator(".applicantPage");
  const lookup = p.locator("[name=receipt]");
  const nickname = p.locator("[name=nickname]");
  const fit = async () => {
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await checkContrast(
      page,
      ":is(a, span, strong, h1, p, label, input:not([type=checkbox]), select, summary, button, code, dt, dd)",
    );
  };
  const switchTo = async (route, field) => {
    const link = page.locator('.applicantLinks a[href="#' + route + '"]');
    assert.equal(await link.locator("strong").innerText(), cfg.nav[route]);
    await link.click();
    await field.waitFor();
    assert.equal(await page.locator("h1").innerText(), cfg.nav[route]);
    assert.ok((await field.inputValue()) === "");
    await fit();
  };

  const backTo = async (entry) => {
    await p.goBack();
    await entry.and(p.locator(":focus")).waitFor();
    assert.ok(
      await entry.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return (
          el === document.activeElement &&
          box.top >= 0 &&
          box.bottom <= innerHeight
        );
      }),
      "Back must focus the original visible control",
    );
  };
  await p.emulateMedia({ colorScheme: "dark" });
  p.on("request", record);
  try {
    // The destination may have a different menu layout by the time Back is used.
    const menu = p.locator("button.mobile");
    const first = cfg.features.news && cfg.news[0];
    for (const [before, after] of [
      [320, 320],
      [1440, 1440],
      [900, 901],
      [901, 900],
    ]) {
      const origin =
        before === after
          ? "home"
          : first
            ? "news/" + first.id + "/read"
            : "join";
      const title =
        before === after
          ? cfg.name
          : (first?.title ?? "志愿者招募") + " · " + cfg.name;
      await p.goto(root + "/#" + origin);
      await p.waitForFunction((t) => document.title === t, title);
      for (const route of ["apply", "status"]) {
        await p.setViewportSize({ width: before, height: 700 });
        if (before <= 900) await menu.press("Enter");
        const link = p.locator('nav a[href="#' + route + '"]');
        await link.press("Enter");
        await page.locator("main:focus").waitFor();
        await p.setViewportSize({ width: after, height: 700 });
        await backTo(after <= 900 ? menu : link);
        assert.equal(await menu.getAttribute("aria-expanded"), "false");
        assert.equal(await p.title(), title);
      }
    }
    assert.deepEqual(posts, []);
    for (const width of [320, 1440]) {
      posts.length = 0;
      await p.setViewportSize({ width, height: 700 });
      const actions = p.locator("#join .joinActions");
      for (const start of ["home", "join"]) {
        await p.goto(root + "/#" + start);
        for (const route of ["apply", "status"]) {
          const entry =
            start === "home"
              ? p
                  .locator(".hero .buttons")
                  .getByRole("button", { name: cfg.nav[route], exact: true })
              : actions.locator('a[href="#' + route + '"]');
          await entry.press("Enter");
          await page.locator("main:focus").waitFor();
          await backTo(entry);
        }
      }
      await actions.waitFor();
      assert.ok(
        await p.evaluate(() => {
          const scheme = getComputedStyle(document.documentElement).colorScheme;
          return (
            matchMedia("(prefers-color-scheme: dark)").matches &&
            scheme.includes("light") &&
            !scheme.includes("dark")
          );
        }),
      );
      await checkContrast(actions, ":is(a, span)", 4);
      await actions.locator('[href="#apply"]').click();
      await nickname.waitFor();
      assert.ok(
        await nickname.evaluate((el) =>
          [el, el.closest("main")].every(
            (node) =>
              getComputedStyle(node).backgroundColor === "rgb(255, 255, 255)",
          ),
        ),
      );
      await switchTo("status", lookup);
      await switchTo("apply", nickname);

      await nickname.fill("Pine");
      await p.locator("[name=email]").fill("pine@example.org");
      await p.locator("select").selectOption(cfg.directions[0]);
      const consent = p.locator("[name=consent]");
      assert.ok(
        await consent.evaluate(
          (el) =>
            document.getElementById(el.getAttribute("aria-describedby"))
              ?.textContent ===
            document.querySelector("form .info")?.textContent,
        ),
      );
      await consent.check();
      const note = page.locator(".recruitNote");
      await note.locator("summary").press("Enter");
      await note.locator("p").waitFor();
      assert.equal(await note.locator("p").textContent(), cfg.recruit);
      await fit();
      await note.locator("summary").click();
      assert.equal(await nickname.inputValue(), "Pine");
      assert.deepEqual(posts, []);

      await page.getByRole("button", { name: "提交申请" }).click();
      const code = p.locator("main:focus .receipt");
      await code.waitFor();
      assert.ok(
        await code.evaluate(
          (el) => el.getBoundingClientRect().bottom <= innerHeight,
        ),
      );
      const receipt = await code.textContent();
      assert.ok(/^[0-9a-f]{48}$/.test(receipt));
      await fit();
      await page.locator('main a[href="#status"]').click();
      await lookup.waitFor();
      assert.ok((await lookup.inputValue()) === "");
      assert.equal(posts.length, 1);
      await lookup.fill(receipt);
      await lookup.press("Enter");
      const result = page.locator(".receiptResult");
      await result.waitFor();
      const details = await result.locator("dd").allInnerTexts();
      assert.equal(details.length, 3);
      assert.ok(
        details[0] === "待审核" &&
          details[1] === cfg.directions[0] &&
          details[2],
      );
      assert.ok(
        await p.evaluate(
          (value) =>
            location.hash === "#status" &&
            !JSON.stringify([
              location.href,
              history.state,
              document.title,
              localStorage,
              sessionStorage,
              document.body.innerText,
            ]).includes(value),
          receipt,
        ),
      );
      await fit();

      await result.getByRole("button", { name: "清空查询" }).click();
      await p.locator("[name=receipt]:focus").waitFor();
      assert.ok((await lookup.inputValue()) === "");
      assert.equal(await result.count(), 0);
      await page.locator('a[href="#join"]').click();
      await p.locator("#join h2:focus").waitFor();
      assert.deepEqual(posts, [
        [
          cfg.apiPath + "/apply",
          false,
          ["consent", "direction", "email", "nickname"],
        ],
        [cfg.apiPath + "/status", false, ["receipt"]],
      ]);
    }
  } finally {
    p.off("request", record);
    await p.emulateMedia({ colorScheme: null });
  }
}
