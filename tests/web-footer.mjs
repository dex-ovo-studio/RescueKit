import assert from "node:assert/strict";
import { checkModifiedClicks } from "./web-reading.mjs";

export async function checkFooter(page, root, cfg, ready) {
  const admin = cfg.features.apply && cfg.features.admin;
  const thanks = process.env.CHECK_PUBLIC_PROJECTS === "fixture";
  const links = (id) => page.locator(`footer a[href="#${id}"]`);
  assert.equal(await links("admin").count(), Number(admin));
  for (const id of ["admin", "thanks"]) {
    if (!(id === "admin" ? admin : thanks)) continue;
    const link = links(id);
    const destination = page.locator(
      id === "admin" ? "main:focus [name=key]" : "#thanks-title:focus",
    );
    for (const width of [320, 1280]) {
      const source =
        width === 320 ? "home" : id === "admin" ? "apply" : "thanks/projects";
      await page.setViewportSize({ width, height: 740 });
      if (source === "thanks/projects") {
        await page.goto(root + "/#thanks");
        await page.locator('main a[href="#thanks/projects"]').press("Enter");
      } else await page.goto(root + "/#" + source);
      await page
        .locator(
          source === "home"
            ? ".hero"
            : source === "apply"
              ? "[name=nickname]"
              : ".publishedProjects",
        )
        .waitFor();
      await ready();
      await checkModifiedClicks(link);
      if (width === 320) await link.press("Enter");
      else await link.click();
      await destination.waitFor();
      // Activating the current link again should refocus its destination
      // without adding a duplicate history entry.
      await link.press("Enter");
      await destination.waitFor();
      await page.keyboard.press("Tab");
      await page
        .locator(
          id === "admin"
            ? "[name=key]:focus"
            : 'main a[href="#thanks/projects"]:focus',
        )
        .waitFor();
      for (const forward of [false, true]) {
        if (forward) {
          await page.goForward();
          await destination.waitFor();
        }
        await page.goBack();
        await link.and(page.locator(":focus")).waitFor();
        await ready();
        assert.equal(new URL(page.url()).hash, "#" + source);
        assert.ok(
          await link.evaluate((el) => {
            const box = el.getBoundingClientRect();
            return (
              box.top >= 0 &&
              box.bottom <= innerHeight &&
              box.left >= 0 &&
              box.right <= innerWidth &&
              el.contains(
                document.elementFromPoint(
                  box.x + box.width / 2,
                  box.y + box.height / 2,
                ),
              )
            );
          }),
          "The original footer link must be visible after Back",
        );
        if (cfg.features.contact) {
          await page.keyboard.press("Shift+Tab");
          await page.locator("footer a:focus").waitFor();
          await page.keyboard.press("Tab");
          await link.and(page.locator(":focus")).waitFor();
        }
      }
      if (source === "thanks/projects") {
        // Both neighbors are the note. Forward from the first visit is
        // a directory jump, not a return from the footer.
        await page.goBack();
        await page.locator('main a[href="#thanks/projects"]').waitFor();
        await page.goForward();
        await page.locator(".publishedProjects").waitFor();
        await page.locator("#thanks-title:focus").waitFor();
        // A link inside the directory can open the same note. It must
        // replace the old footer destination on this history entry.
        await page.locator('main a[href="#thanks"]').press("Enter");
        await destination.waitFor();
        await page.goBack();
        await page.locator(".publishedProjects").waitFor();
        await page.locator("#thanks-title:focus").waitFor();
      }
    }
    for (const feed of ["news", "events"]) {
      if (!cfg.features[feed] || !cfg[feed].length) continue;
      const entry = feed + "/" + cfg[feed][0].id;
      const open = page.locator(`details[id="${entry}"][open]`);
      await page.goto(root + "/#" + entry);
      await open.locator("summary:focus").waitFor();
      await ready();
      await link.press("Enter");
      await destination.waitFor();
      await page.goBack();
      await link.and(page.locator(":focus")).waitFor();
      await ready();
      assert.equal(await open.count(), 1);
    }
  }
}
