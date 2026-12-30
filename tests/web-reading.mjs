import assert from "node:assert/strict";

async function checkModifiedClicks(link) {
  // Observe the event after the app handles it, then suppress the browser's
  // own new window or download. The current tab must remain untouched.
  const unchanged = await link.evaluate((a) => {
    const before = () =>
      JSON.stringify([location.href, history.length, history.state]);
    const initial = before();
    return ["ctrlKey", "metaKey", "shiftKey", "altKey"].every((key) => {
      let native = false;
      window.addEventListener(
        "click",
        (event) => {
          native = !event.defaultPrevented;
          event.preventDefault();
        },
        { once: true },
      );
      a.dispatchEvent(
        new MouseEvent("click", {
          [key]: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      return native && before() === initial;
    });
  });
  assert.ok(
    unchanged,
    "Modified headline clicks preserve native behavior and history",
  );
}

export async function checkReading(page, root, cfg, ready) {
  const hash = () => new URL(page.url()).hash;
  const current = page.locator("nav [aria-current]");
  const article = page.locator("main article");
  const visible = async (target) => {
    await target.waitFor();
    await ready();
    assert.ok(
      await target.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return (
          box.top >= 0 &&
          box.top < innerHeight &&
          document.documentElement.scrollWidth <= innerWidth + 1
        );
      }),
      "Reading focus or overflow",
    );
  };

  for (const feed of ["news", "events"]) {
    const items = cfg.features[feed] ? cfg[feed] : [];
    const anchor = (item) => "#" + feed + "/" + item.id;
    const entry = (item) => page.locator(`details[id="${feed}/${item.id}"]`);
    const checkSummary = async (item) => {
      await visible(entry(item).locator("summary:focus"));
      await entry(item).locator("p").waitFor();
      assert.equal(hash(), anchor(item));
      assert.equal(await page.title(), cfg.nav[feed] + " · " + cfg.name);
      assert.equal(await article.count(), 0);
    };
    const checkArticle = async (item) => {
      const title = item.title ?? item.name;
      await visible(article.locator("h1:focus"));
      assert.equal(hash(), anchor(item) + "/read");
      assert.equal(await current.getAttribute("href"), "#" + feed);
      assert.equal(await page.title(), title + " · " + cfg.name);
      assert.equal(await article.locator("h1").textContent(), title);
      assert.equal(await article.locator("p").textContent(), item.detail);
      assert.deepEqual(
        await article.locator(".readingMeta span").allTextContents(),
        [cfg.nav[feed], item.date ?? item.month + " 月 " + item.day + " 日"],
      );
      assert.deepEqual(
        await article.locator("dd").allTextContents(),
        feed === "events" ? [item.time, item.place, item.status] : [],
      );
      assert.equal(
        await article.locator("a").getAttribute("href"),
        anchor(item),
      );
      assert.equal(await page.locator(".hero, details").count(), 0);
    };

    await page.setViewportSize({ width: 320, height: 740 });
    // Disabled feeds can still contain a valid ID, even one used by the other feed.
    let missing = "removed";
    while (items.some((item) => item.id === missing)) missing += "_";
    const stale =
      !cfg.features[feed] && cfg[feed][0] ? cfg[feed][0].id : missing;
    await page.goto("about:blank");
    await page.goto(root + "/#" + feed + "/" + stale + "/read");
    await page.locator(".hero").waitFor();
    await ready();
    if (items.length) await visible(page.locator("#" + feed + " h2:focus"));
    assert.equal(
      await current.getAttribute("href"),
      items.length ? "#" + feed : "#home",
    );
    assert.equal(
      await page.title(),
      items.length ? cfg.nav[feed] + " · " + cfg.name : cfg.name,
    );
    assert.equal(await page.locator("article, details[open]").count(), 0);
    if (!items.length) {
      assert.equal(await page.locator(`a[href^="#${feed}/"]`).count(), 0);
      continue;
    }

    // The headline is a direct link, even when the home page has a fragment.
    const first = items[0];
    const headline = page.locator(`.headlines a[href="${anchor(first)}/read"]`);
    await page.goto(root + "/#home");
    await page.locator(".hero").waitFor();
    await ready();
    await checkModifiedClicks(headline);
    await headline.press("Enter");
    await checkArticle(first);
    await page.goBack();
    await visible(page.locator(".headlines a:focus"));
    assert.equal(hash(), "#home");
    assert.equal(await page.title(), cfg.name);
    assert.ok(await headline.evaluate((a) => a === document.activeElement));
    assert.equal(await page.locator("details[open]").count(), 0);
    await page.goForward();
    await checkArticle(first);
    await page.keyboard.press("Tab");
    await article.locator("a:focus").waitFor();
    await page.keyboard.press("Enter");
    await checkSummary(first);

    // Clicking a headline from the list still returns to that headline on Back.
    await page.setViewportSize({ width: 1440, height: 900 });
    await headline.click();
    await checkArticle(first);
    await page.goBack();
    await visible(page.locator(".headlines a:focus"));
    assert.equal(hash(), anchor(first));
    assert.ok(await headline.evaluate((a) => a === document.activeElement));

    // The same history entry can then be reused by the list. The old
    // headline must not take focus away from the newly selected summary.
    await entry(first).locator("summary").press("Enter");
    await entry(first).locator("a").click();
    await checkArticle(first);
    await page.goBack();
    await checkSummary(first);
    await page.setViewportSize({ width: 320, height: 740 });

    // A native disclosure may have been opened without a matching URL.
    const last = items.at(-1);
    await page.goto("about:blank");
    await page.goto(root + "/#" + feed);
    await page.locator(".hero").waitFor();
    await ready();
    await entry(last).locator("summary").press("Enter");
    await page.keyboard.press("Tab");
    const link = entry(last).locator("a:focus");
    assert.equal(await link.getAttribute("href"), anchor(last) + "/read");
    await page.keyboard.press("Enter");
    await checkArticle(last);
    await page.goBack();
    await checkSummary(last);
    await page.goForward();
    await checkArticle(last);
    await page.reload();
    await checkArticle(last);
    await page.keyboard.press("Tab");
    await article.locator("a:focus").waitFor();
    await page.keyboard.press("Enter");
    await checkSummary(last);

    // Shared links also work without history or a previous visit to the feed.
    await page.goto("about:blank");
    await page.goto(root + "/" + anchor(first) + "/read");
    await checkArticle(first);
    await page.setViewportSize({ width: 1440, height: 900 });
    await checkArticle(first);
    await article.locator("a").click();
    await checkSummary(first);
    await entry(first).locator("a").click();
    await checkArticle(first);
    await page.goto(root + "/" + anchor(first) + "/read/extra");
    await visible(page.locator("#" + feed + " h2:focus"));
    assert.equal(await page.locator("article, details[open]").count(), 0);
  }
}
