import assert from "node:assert/strict";
import { session } from "./mini-runtime.mjs";
import { contrast } from "../tools/mini.mjs";
const asHex = (rgb) =>
  "#" +
  rgb
    .match(/\d+/g)
    .slice(0, 3)
    .map((x) => Number(x).toString(16).padStart(2, "0"))
    .join("");

export async function checkDisplay(p, cfg, render, drawPage, trigger) {
  let accessibilityChecks = 0;
  for (const colorScheme of ["light", "dark"]) {
    await p.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const size of [16, 19, 22]) {
      const client = session({
        features: {
          ...cfg.features,
          apply: true,
          events: true,
          about: true,
          news: true,
        },
      });
      client.wx.getAppBaseInfo = () => ({ fontSizeSetting: size });
      for (const [page, options] of [
        ["home", {}],
        ["detail", { view: "event" }],
        ["apply", {}],
        ["me", {}],
      ]) {
        const controller = await render(page, options, false, 0, client);
        if (page === "apply") {
          await trigger(controller, "wx-form", "bindsubmit", {});
          await drawPage("apply", controller);
        }
        if (
          colorScheme === "dark" &&
          size === 19 &&
          page === "home" &&
          process.env.CAPTURE === "1"
        ) {
          await p.screenshot({
            path: "docs/screenshots/mini-night.jpg",
            quality: 92,
            fullPage: true,
          });
        }
        for (const [width, height, left, right, bottom] of [
          [280, 542, 0, 0, 20],
          [320, 480, 0, 0, 24],
          [390, 756, 0, 0, 28],
          [667, 285, 44, 8, 16],
          [844, 360, 8, 54, 12],
          [820, 1040, 0, 0, 24],
        ]) {
          await p.setViewportSize({ width, height });
          const result = await p.evaluate(
            ({ left, right, bottom }) => {
              for (const [key, v] of Object.entries({ left, right, bottom }))
                document.documentElement.style.setProperty(
                  "--safe-" + key,
                  v + "px",
                );
              const root = document.querySelector(".shell"),
                styles = getComputedStyle(root);
              const checks = [
                ...document.querySelectorAll(
                  "wx-button,wx-picker,wx-input,.agree",
                ),
              ];
              const overflow = checks
                .filter((el) => {
                  const box = el.getBoundingClientRect();
                  return (
                    box.left < left - 1 ||
                    box.right > innerWidth - right + 1 ||
                    box.width < 43.95 ||
                    box.height < 43.95 ||
                    el.scrollWidth > el.clientWidth + 1 ||
                    (el.matches("wx-picker,.agree") &&
                      el.scrollHeight > el.clientHeight + 1)
                  );
                })
                .map((el) => el.className || el.localName);
              const normal = checks.filter((el) =>
                el.matches("wx-input,wx-picker,wx-button"),
              );
              const focusMissing = normal
                .filter((el) => {
                  el.focus({ preventScroll: true });
                  return (
                    document.activeElement !== el ||
                    getComputedStyle(el).outlineStyle === "none"
                  );
                })
                .map((el) => el.className || el.localName);
              const primary = document.querySelector(".primary");
              const link = document.querySelector(
                ".link,.error,.month,.notice-label",
              );
              return {
                paper: styles.getPropertyValue("--paper").trim(),
                size: parseFloat(styles.fontSize),
                bottom: parseFloat(styles.paddingBottom),
                overflow,
                focusMissing,
                width: document.documentElement.scrollWidth,
                button: primary
                  ? [
                      getComputedStyle(primary).backgroundColor,
                      getComputedStyle(primary).color,
                    ]
                  : [],
                accent: link ? getComputedStyle(link).color : "",
                field: document.querySelector("wx-input")
                  ? getComputedStyle(document.querySelector("wx-input"))
                      .backgroundColor
                  : "",
              };
            },
            { left, right, bottom },
          );
          const label = JSON.stringify({ page, colorScheme, size, width });
          assert.equal(result.size, size, label);
          assert.equal(
            result.paper,
            colorScheme === "light" ? "#fff" : "#182631",
            label,
          );
          if (result.button.length)
            assert(contrast(...result.button.map(asHex)) >= 4.5, label);
          if (result.accent)
            assert(
              contrast(
                asHex(result.accent),
                colorScheme === "dark" ? "#182631" : "#ffffff",
              ) >= 4.5,
              label,
            );
          assert(result.bottom >= bottom, label);
          assert(result.width <= width + 1, label);
          assert.deepEqual(result.overflow, [], label);
          assert.deepEqual(result.focusMissing, [], label);
          if (page === "apply")
            assert.equal(
              result.field,
              colorScheme === "dark" ? "rgb(33, 51, 64)" : "rgb(246, 248, 250)",
              label,
            );
          accessibilityChecks++;
        }
      }
    }
  }
  assert.equal(accessibilityChecks, 144);
  console.log("Appearance and insets:", accessibilityChecks, "checks passed");
}
